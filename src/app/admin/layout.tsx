import "@fontsource/mulish/600.css";
import "@fontsource/mulish/700.css";
import "@fontsource/radio-canada-big/400.css";
import "@fontsource/radio-canada-big/500.css";
import "@fontsource/radio-canada-big/600.css";
import "@fontsource/source-code-pro/500.css";
import "@fontsource/source-code-pro/600.css";
import "material-symbols/outlined.css";

// Scoped dark theme ("Obsidian Forge"): see .admin in globals.css.
export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="admin min-h-screen">{children}</div>;
}
