interface GTMNoScriptProps {
  gtmId: string;
}

/**
 * Google Tag Manager NoScript Component
 * Provides fallback tracking for users with JavaScript disabled
 * This should be placed immediately after the opening <body> tag
 */
export default function GTMNoScript({ gtmId }: GTMNoScriptProps) {
  if (!gtmId) {
    return null;
  }

  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
        title="Google Tag Manager"
      />
    </noscript>
  );
}
