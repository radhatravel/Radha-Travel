interface WhatsAppIconProps {
  className?: string;
}

/**
 * Official round WhatsApp speech-bubble + phone handset icon in signature green (#25D366).
 */
export function WhatsAppIcon({ className = "h-4 w-4 shrink-0" }: WhatsAppIconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      {/* Crisp white speech-bubble outer edge so green stays legible on navy, yellow, and cream */}
      <path
        fill="#FFFFFF"
        d="M16 2C8.82 2 3 7.82 3 15c0 2.54.73 4.91 1.99 6.91L3 29l7.29-1.91A12.93 12.93 0 0 0 16 28c7.18 0 13-5.82 13-13S23.18 2 16 2z"
      />
      {/* Signature WhatsApp green bubble */}
      <path
        fill="#25D366"
        d="M16 4.1C9.98 4.1 5.1 8.98 5.1 15c0 2.18.64 4.21 1.75 5.91l.27.43-1.14 4.17 4.28-1.12.41.25A10.85 10.85 0 0 0 16 25.9c6.02 0 10.9-4.88 10.9-10.9S22.02 4.1 16 4.1z"
      />
      {/* Classic white phone receiver inside */}
      <path
        fill="#FFFFFF"
        d="M22.02 18.23c-.33-.16-1.95-.96-2.25-1.07-.3-.11-.52-.16-.74.16-.22.33-.85 1.07-1.04 1.29-.19.22-.38.25-.71.08-.33-.16-1.39-.51-2.64-1.63-.98-.87-1.64-1.95-1.83-2.28-.19-.33-.02-.51.14-.67.15-.15.33-.38.49-.58.16-.19.22-.33.33-.55.11-.22.05-.41-.03-.58-.08-.16-.74-1.78-1.01-2.44-.27-.64-.54-.55-.74-.56l-.63-.01c-.22 0-.58.08-.88.41-.3.33-1.15 1.12-1.15 2.74 0 1.61 1.18 3.17 1.34 3.39.16.22 2.32 3.54 5.62 4.96.78.34 1.4.54 1.88.69.79.25 1.51.22 2.08.13.63-.09 1.95-.8 2.22-1.57.27-.77.27-1.43.19-1.57-.08-.14-.3-.22-.63-.38z"
      />
    </svg>
  );
}
