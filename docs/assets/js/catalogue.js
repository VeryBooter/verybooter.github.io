// This is the single editable source for the collection. Add verified links here.
const exhibitDescriptions = {
  sailbot:
    "Autonomous sailing brings navigation, sensing, and control together on the water. Explore the Pitt SailBot repository and website for project documentation.",
  rocket:
    "A rocketry exhibit, represented by a launch vehicle and a propulsion study.",
  house:
    "A collaborative design exhibit, presented as a blueprint that develops into a constructed space.",
  drone: "An aerial robotics concept, represented by a quadrotor model.",
  voxelcraft:
    "A voxel-based world built from blocks. Explore the source code and rendering work in the VoxelCraft repository.",
  hackathon:
    "Merry-Men is presented with the collaborative projects in the museum's Art section.",
  games:
    "An indie-game collaboration, presented alongside Merry-Men and House in the museum's Art section.",
  kichua: "A language-research exhibit in the museum's Work section.",
  drawing:
    "A face study in line. Click anywhere or press Escape to close the artwork.",
  photography: "Photography and the practice of noticing everyday details.",
  lamp: "A study of light and everyday objects.",
  cooking: "A quiet moment with a warm drink.",
  satellite: "A study of satellite navigation and signals.",
};
export const projects = [
  [
    "sailbot",
    "SailBot",
    "Autonomous sailing",
    "Engineering",
    "A small vessel. A much bigger question.",
    "Tell the story of your sailing work: your role, the systems you explored, and what happened on the water.",
    "sail",
  ],
  [
    "rocket",
    "SOAR / Rocket",
    "Looking upward",
    "Engineering",
    "An idea with a little more altitude.",
    "Add your involvement in SOAR, the rocket systems you worked on, and what you learned along the way.",
    "launch",
  ],
  [
    "house",
    "MIPS home design",
    "Spaces for living",
    "Design",
    "Making room for an idea.",
    "Introduce your home design project or competition. Add the original brief, drawings, and your design decisions.",
    "lift",
  ],
  [
    "drone",
    "Samsara Drone",
    "Flight, in miniature",
    "Engineering",
    "A different perspective on the everyday.",
    "Describe this drone project, its purpose, and your contribution. Replace this text with verified project details.",
    "fly",
  ],
  [
    "cooking",
    "A Quiet Mug",
    "A little warmth",
    "Life",
    "A warm pause between ideas.",
    "Share a favorite drink or a small daily ritual. Replace this placeholder with your own story.",
    "toss",
  ],
  [
    "voxelcraft",
    "VoxelCraft",
    "A world, one block at a time",
    "Software",
    "Build a place where the rules are yours.",
    "Introduce your Minecraft-inspired personal project. Describe the world, the rendering, or the mechanics you built.",
    "burst",
  ],
  [
    "hackathon",
    "Merry-Men",
    "A sprint of ideas",
    "Software",
    "A curious cat and a question worth chasing.",
    "Add the official project name, event, collaborators, and your contribution. Any award details should be verified before publication.",
    "arrow",
  ],
  [
    "photography",
    "Photography",
    "The art of noticing",
    "Life",
    "A collection of moments worth keeping.",
    "Add your photographs and the stories behind them. This camera is a place for your way of seeing.",
    "aperture",
  ],
  [
    "lamp",
    "The Desk Lamp",
    "A familiar pool of light",
    "Life",
    "A small object with a place in the story.",
    "Use this exhibit for your workspace, a favorite object, or a design observation. Make the meaning your own.",
    "light",
  ],
  [
    "satellite",
    "Satellite / GNSS",
    "Finding a place in the world",
    "Engineering",
    "An orbit, a signal, a position.",
    "Describe your work or interests in satellite navigation, GNSS, and RTK. Add the actual hardware and results when ready.",
    "orbit",
  ],
  [
    "drawing",
    "Face Drawing",
    "Thinking in lines",
    "Design",
    "A face, reduced to a few deliberate marks.",
    "Replace this illustrative line portrait with your drawings and describe what you enjoy about making them.",
    "draw",
  ],
  [
    "games",
    "Indie Game",
    "Making worlds together",
    "Software",
    "A place to turn play into something you make.",
    "Add the club’s confirmed name, your role, and the games you have made together.",
    "pixels",
  ],
  [
    "kichua",
    "Kichua Research",
    "Language research",
    "Research",
    "A language, its speakers, and questions worth studying.",
    "Add the verified research question, your role, methods, and findings. This space deliberately makes no claims about results or affiliations.",
    "toucan",
  ],
].map(
  (
    [id, title, subtitle, category, summary, description, animation],
    index,
  ) => ({
    id,
    title,
    subtitle,
    category,
    summary,
    description: exhibitDescriptions[id] || description,
    animation,
    duration: id === "drawing" ? 220 : 650,
    number: id === "kichua" ? "R" : String(index + 1).padStart(2, "0"),
    placeholder: false,
    links:
      id === "sailbot"
        ? [
            {
              label: "Repository",
              href: "https://github.com/PittSailbot/Sailbot",
            },
            {
              label: "SailBot website",
              href: "https://pittsailbot.github.io/",
            },
          ]
        : id === "voxelcraft"
          ? [
              {
                label: "Repository",
                href: "https://github.com/VeryBooter/voxelcraft_reconstructed2",
              },
            ]
          : [],
    presentation: ["photography", "lamp", "cooking"].includes(id)
      ? "effect"
      : id === "drawing"
        ? "display"
        : ["house", "games"].includes(id)
          ? "interactive"
          : "story",
  }),
);

export const getProject = (id) => projects.find((project) => project.id === id);
export function projectFromHash(hash) {
  const match = /^#project\/([a-z0-9-]+)$/.exec(hash);
  return match ? getProject(match[1]) : undefined;
}
