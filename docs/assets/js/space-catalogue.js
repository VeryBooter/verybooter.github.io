export const spaces = [
  {
    id: "gallery",
    title: "Gallery",
    note: "A collection of images",
    zone: "arts",
  },
  {
    id: "concepts",
    title: "Concepts",
    note: "Objects, machines and speculative designs",
    zone: "making",
    parent: "museum",
  },
  {
    id: "work",
    title: "Work",
    note: "SailBot · Kichua · SOAR · Drone",
    zone: "work",
    parent: "museum",
  },
  {
    id: "art",
    title: "Art & Collaboration",
    note: "Merry-Men · Indie Game · House · Cinema",
    zone: "arts",
    parent: "museum",
  },
  {
    id: "projects",
    title: "Personal Projects",
    note: "VoxelCraft · a world built from blocks",
    zone: "home",
  },
  {
    id: "kitchen",
    title: "Kitchen",
    note: "Cooking, coffee & a warm stove",
    zone: "home",
  },
  {
    id: "library",
    title: "Library",
    note: "Books, writing & calligraphy",
    zone: "home",
  },
  {
    id: "workshop",
    title: "Workshop",
    note: "Soldering bench & mechanical tools",
    zone: "making",
  },
  {
    id: "museum",
    title: "Museum",
    note: "Paintings, sculpture & concept models",
    zone: "making",
  },
  {
    id: "optics",
    title: "Light room",
    note: "Lenses, glass & moving light",
    zone: "making",
  },
  {
    id: "garden",
    title: "Garden",
    note: "Mountain pillars, lake & moon gate",
    zone: "outside",
  },
  {
    id: "farmland",
    title: "Little farmland",
    note: "Raised beds & a growing patch",
    zone: "outside",
  },
  {
    id: "cinema",
    parent: "art",
    title: "Cinema",
    note: "Lens Dwellers & a small stage",
    zone: "arts",
  },
  {
    id: "music",
    title: "Music studio",
    note: "Keys, mixing desk & listening",
    zone: "arts",
  },
  {
    id: "closet",
    title: "Dressing room",
    note: "Clothes & material studies",
    zone: "arts",
  },
  {
    id: "benedum",
    title: "Benedum Hall",
    note: "Enter the hall → SailBot workshop",
    zone: "work",
  },
  {
    id: "desk",
    title: "Game Development",
    note: "At my desk, making games",
    zone: "work",
  },
  {
    id: "sailbot",
    title: "SailBot room",
    note: "Boat, electronics & project links",
    zone: "work",
  },
];

// The two collections share models but have disjoint room navigation.
export const careerRoomIds = [
  "projects",
  "gallery",
  "museum",
  "concepts",
  "work",
  "art",
  "cinema",
  "optics",
  "benedum",
  "desk",
  "sailbot",
];
export function collectionForRoom(id) {
  return careerRoomIds.includes(id) ? "career" : "personal";
}
export function roomsForCollection(collection) {
  return spaces.filter((room) => collectionForRoom(room.id) === collection);
}
