import { site } from "@/lib/site";

// The thin strip at the very top. Edit the messages in content/site.json.
export function AnnouncementBar() {
  if (site.announcements.length === 0) return null;
  return (
    <div className="bg-spruce text-paper">
      <ul className="container-page flex min-h-9 items-center justify-center gap-x-8 py-2 text-center">
        {site.announcements.map((message, index) => (
          <li key={message} className={`label ${index === 0 ? "" : "hidden lg:block"}`}>
            {message}
          </li>
        ))}
      </ul>
    </div>
  );
}
