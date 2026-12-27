interface TipRecipientProps {
  address: string;
  name?: string;
  avatarUrl?: string;
  postId: string | number;
}

export function TipRecipient({ address, name, avatarUrl, postId }: TipRecipientProps) {
  const suffix = address.slice(-8);
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", overflowWrap: "anywhere" }}>
      <div
        aria-hidden="true"
        style={{
          flex: "0 0 40px",
          height: 40,
          borderRadius: "50%",
          overflow: "hidden",
          background: "#6d28d9",
          color: "white",
          position: "relative",
          lineHeight: "40px",
          textAlign: "center",
        }}
      >
        {(name || suffix).slice(0, 2).toUpperCase()}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarUrl || `https://effigy.im/a/${encodeURIComponent(address)}.svg`}
          alt=""
          width={40}
          height={40}
          style={{ position: "absolute", inset: 0, objectFit: "cover" }}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      </div>
      <div style={{ minWidth: 0, textAlign: "left" }}>
        <strong>{name ? `@${name}` : "Creator"}</strong> · Post #{postId}
        <div>
          Wallet ending in <code>{suffix}</code>
        </div>
        <details>
          <summary style={{ cursor: "pointer", textDecoration: "underline", paddingBlock: 6 }}>
            Full wallet address
          </summary>
          <code style={{ userSelect: "all" }}>{address}</code>
        </details>
      </div>
    </div>
  );
}
