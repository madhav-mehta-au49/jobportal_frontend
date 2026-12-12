import React from 'react';

interface JSONLDScriptProps {
  data: Record<string, unknown>;
}

/** Renders a JSON-LD `<script>` block for SEO (plan 6.6). */
const JSONLDScript: React.FC<JSONLDScriptProps> = ({ data }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
  />
);

export default JSONLDScript;
