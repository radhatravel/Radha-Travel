import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationCreds,
  type AuthenticationState,
  type SignalDataTypeMap,
} from "@whiskeysockets/baileys";
import mongoose, { Schema } from "mongoose";

const waSessionSchema = new Schema(
  {
    sessionId: { type: String, required: true },
    key: { type: String, required: true },
    value: { type: String, required: true },
  },
  { timestamps: true, versionKey: false }
);
waSessionSchema.index({ sessionId: 1, key: 1 }, { unique: true });

const WaSessionModel =
  mongoose.models.WaSession ||
  mongoose.model("WaSession", waSessionSchema, "wa_sessions");

/**
 * MongoDB-backed Baileys auth state:
 * Stores WhatsApp credentials & Signal keys inside Atlas M0 (`wa_sessions`),
 * so your QR login survives Render restarts & redeploys with ZERO paid disk needed!
 */
export async function useMongoAuthState(
  mongodbUri: string,
  dbName: string,
  sessionId: string
): Promise<{
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
  clearSession: () => Promise<void>;
}> {
  if (mongoose.connection.readyState === 0) {
    mongoose.set("strictQuery", true);
    await mongoose.connect(mongodbUri, {
      dbName,
      maxPoolSize: 3, // Lightweight for Atlas M0 free tier
      minPoolSize: 1,
      serverSelectionTimeoutMS: 8000,
    });
    console.log(
      `[mongo-auth] Connected to MongoDB Atlas db="${dbName}" (session="${sessionId}")`
    );
  }

  const readData = async (key: string): Promise<unknown | null> => {
    const doc = await WaSessionModel.findOne({ sessionId, key })
      .select({ value: 1, _id: 0 })
      .lean<{ value?: string } | null>();
    if (!doc?.value) return null;
    return JSON.parse(doc.value, BufferJSON.reviver);
  };

  const writeData = async (key: string, data: unknown): Promise<void> => {
    const serialized = JSON.stringify(data, BufferJSON.replacer);
    await WaSessionModel.updateOne(
      { sessionId, key },
      { $set: { value: serialized } },
      { upsert: true }
    );
  };

  const removeData = async (key: string): Promise<void> => {
    await WaSessionModel.deleteOne({ sessionId, key });
  };

  const creds: AuthenticationCreds =
    ((await readData("creds")) as AuthenticationCreds | null) || initAuthCreds();

  const state: AuthenticationState = {
    creds,
    keys: {
      get: async <T extends keyof SignalDataTypeMap>(
        type: T,
        ids: string[]
      ): Promise<{ [id: string]: SignalDataTypeMap[T] }> => {
        const result: { [id: string]: SignalDataTypeMap[T] } = {};
        if (ids.length === 0) return result;
        const dbKeys = ids.map((id) => `${type}-${id}`);
        const docs = await WaSessionModel.find({
          sessionId,
          key: { $in: dbKeys },
        })
          .select({ key: 1, value: 1, _id: 0 })
          .lean<{ key: string; value: string }[]>();

        const prefix = `${type}-`;
        for (const doc of docs) {
          const id = doc.key.slice(prefix.length);
          let value = JSON.parse(doc.value, BufferJSON.reviver);
          if (type === "app-state-sync-key" && value) {
            value = proto.Message.AppStateSyncKeyData.fromObject(value);
          }
          result[id] = value as SignalDataTypeMap[T];
        }
        return result;
      },
      set: async (data) => {
        const ops: Promise<unknown>[] = [];
        for (const category of Object.keys(data) as Array<keyof SignalDataTypeMap>) {
          const entries = data[category];
          if (!entries) continue;
          for (const id of Object.keys(entries)) {
            const value = entries[id];
            const key = `${category}-${id}`;
            if (value) {
              ops.push(writeData(key, value));
            } else {
              ops.push(removeData(key));
            }
          }
        }
        await Promise.all(ops);
      },
    },
  };

  return {
    state,
    saveCreds: async () => {
      await writeData("creds", state.creds);
    },
    clearSession: async () => {
      await WaSessionModel.deleteMany({ sessionId });
    },
  };
}
