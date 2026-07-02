// Seed three sample house ads for Resono.
// Usage: mongosh mongodb://localhost:27017/resono scripts/seed-ads.js

const now = new Date();
const inOneYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

const ads = [
  {
    title: "Resono Premium — coming soon",
    imageUrl: "https://placehold.co/240x80/1db954/000000?text=Resono+Premium",
    targetUrl: "https://resono.app/premium",
    corner: "BottomRight",
    active: true,
    weight: 5,
    startsAt: now,
    endsAt: inOneYear,
  },
  {
    title: "Share your Recap",
    imageUrl: "https://placehold.co/240x80/7c3aed/ffffff?text=Share+your+Recap",
    targetUrl: "https://resono.app/recap",
    corner: "TopRight",
    active: true,
    weight: 3,
    startsAt: now,
    endsAt: inOneYear,
  },
  {
    title: "Import playlists from friends",
    imageUrl: "https://placehold.co/240x80/0ea5e9/ffffff?text=Import+playlists",
    targetUrl: "https://resono.app/share",
    corner: "BottomLeft",
    active: true,
    weight: 1,
    startsAt: now,
    endsAt: inOneYear,
  },
];

// Idempotent: upsert by title.
for (const ad of ads) {
  db.ads.updateOne({ title: ad.title }, { $set: ad }, { upsert: true });
}

print(`Seeded ${ads.length} house ads into '${db.getName()}.ads'.`);
printjson(db.ads.find({}, { title: 1, corner: 1, weight: 1 }).toArray());
