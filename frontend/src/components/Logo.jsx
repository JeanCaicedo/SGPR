// La marca es una mesa vista desde arriba, igual que las del plano del salón
export default function Logo({ tam = 32 }) {
  return (
    <svg className="logo" width={tam} height={tam} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
        <path d="M12 2h8M12 30h8M2 12v8M30 12v8" />
      </g>
      <rect x="5.5" y="5.5" width="21" height="21" rx="5" fill="var(--mango)" />
      <circle cx="16" cy="16" r="6.5" fill="#fffdf9" /><circle cx="16" cy="16" r="3.6" fill="none" stroke="var(--corozo-600)" strokeWidth="1.4" />
    </svg>
  );
}
