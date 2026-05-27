import { useGameStore } from "../store/gameStore";

export function NewsFeed() {
  const newsFeed = useGameStore((s) => s.newsFeed ?? []);

  return (
    <div className="panel news-panel">
      <span>NEWS FEED</span>
      <ul>
        {newsFeed.map((item, idx) => (
          <li key={`${item}-${idx}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
