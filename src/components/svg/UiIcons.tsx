export function BallotBoxIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3.5"
        y="9"
        width="17"
        height="11.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M7.5 9V5.5C7.5 4.4 8.4 3.5 9.5 3.5H14.5C15.6 3.5 16.5 4.4 16.5 5.5V9"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M9.5 14.5L11.3 16.3L15 12.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KeyCodeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="8.5"
        cy="12"
        r="4"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M12.5 12H20.5M18 12V15M15.5 12V14.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4.5 10H15.5M11.5 6L15.5 10L11.5 14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ReplayIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4.2 8.5A6.2 6.2 0 1 1 5.6 14.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M3.5 5.2V8.8H7.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShieldCheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M10 2.6L16 5.1V9.7C16 13.4 13.5 16.4 10 17.6C6.5 16.4 4 13.4 4 9.7V5.1L10 2.6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M7.6 10.1L9.3 11.8L12.7 8.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SparkGridIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="5.5" height="5.5" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
      <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
      <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
      <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.4" fill="currentColor" />
    </svg>
  );
}

export function DevicesIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="4" width="11" height="8.5" rx="1.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M5.5 15.5H10.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <rect x="12.5" y="8" width="5" height="8.5" rx="1.2" fill="#F5F7FB" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

export function MenuToggleIcon({
  open,
  className,
}: {
  open: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <line
        x1="5"
        y1={open ? "12" : "9"}
        x2="19"
        y2={open ? "12" : "9"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        style={{
          transformOrigin: "12px 12px",
          transform: open ? "rotate(45deg)" : "none",
          transition: "transform 200ms ease",
        }}
      />
      <line
        x1="5"
        y1={open ? "12" : "15"}
        x2="19"
        y2={open ? "12" : "15"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        style={{
          transformOrigin: "12px 12px",
          transform: open ? "rotate(-45deg)" : "none",
          transition: "transform 200ms ease",
        }}
      />
    </svg>
  );
}
