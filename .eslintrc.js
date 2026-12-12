module.exports = {
  extends: ["next/core-web-vitals"],
  rules: {
    // Allow unescaped entities in JSX - convert to warnings
    "react/no-unescaped-entities": "warn",
    // Allow missing dependencies in useEffect - convert to warnings
    "react-hooks/exhaustive-deps": "warn",
    // Allow img tags instead of Next Image - convert to warnings  
    "@next/next/no-img-element": "warn",
    // Allow anonymous default exports
    "import/no-anonymous-default-export": "warn",
    // Allow async client components
    "@next/next/no-async-client-component": "warn"
  }
}
