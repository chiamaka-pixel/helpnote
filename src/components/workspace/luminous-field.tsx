export function LuminousField({ orbit = false }: { orbit?: boolean }) {
  return (
    <div className="ws-luminous-field" data-orbit={orbit || undefined} aria-hidden="true">
      <span className="ws-luminous-grid" />
      <span className="ws-luminous-particles"><i /><i /><i /><i /><i /></span>
      {orbit && <span className="ws-luminous-orbit" />}
    </div>
  );
}
