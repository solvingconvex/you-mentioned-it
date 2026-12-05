export const Working = ({ children }: { children: string }) => (
  <p className="working" role="status">
    <span className="dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
    {children}
  </p>
);
