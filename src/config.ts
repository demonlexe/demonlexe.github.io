import { yearsSince } from "./experience.ts";

/** Calendar year I started; every "years of experience" figure derives from it. */
const CAREER_START_YEAR = 2016;
const yearsOfExperience = yearsSince(CAREER_START_YEAR);

export type AvailabilityStatus = "open" | "busy" | "closed";

export type HeaderTab = "home" | "work" | "stack" | "pricing" | "contact";

export interface Skill {
  name: string;
  /** Programming skills are shown purple, everything else blue. */
  kind: "programming" | "other";
}

export interface Profile {
  username: string;
  /** Calendar year I started; the Experience row is calculated from it. */
  careerStartYear: number;
  /** Intro paragraph shown in the Bio row. */
  bio: string;
  /** Call to action on its own line under the bio; a Discord link is appended after it. */
  bioContact: string;
  /** Shown in the Timezone row. */
  timezone: string;
  skills: readonly Skill[];
}

export interface ContactDetails {
  discordUserId: string;
  robloxUsername: string;
  githubUsername: string;
}

export interface StackTool {
  name: string;
  url: string;
  /** Short note on what it is used for. */
  description: string;
}

export interface StackGroup {
  category: string;
  tools: readonly StackTool[];
}

export interface Testimonial {
  /** Username of the person who left the comment. */
  author: string;
  /** The comment, one entry per paragraph. */
  quote: readonly string[];
  /** Optional star rating (1-5) shown under the comment. */
  rating?: number;
}

export interface GameEntry {
  /** Roblox place id: the number in roblox.com/games/<placeId>/... */
  placeId: number;
}

export interface CommunityEntry {
  /** Roblox group id: the number in roblox.com/communities/<groupId>/... */
  groupId: number;
}

export interface WorkVideo {
  /** Caption shown with the video, e.g. "Student side". */
  label: string;
  /** File under public/videos, relative to the site root (self-hosted). */
  file: string;
}

export interface OtherWorkClient {
  name: string;
  /** Roblox group id: the number in roblox.com/communities/<groupId>/... */
  groupId: number;
  /** Community page on roblox.com. */
  url: string;
}

export interface OtherWorkEntry {
  title: string;
  /** Short credit line shown under the title. */
  note?: string;
  /** Community the work was done for; icon and member count are fetched live. */
  client: OtherWorkClient;
  videos: readonly WorkVideo[];
}

/** Pages nested under the site root; each needs a matching `<path>index.html`. */
export const PAGE_PATHS = {
  portfolio: "rbx-portfolio/",
  recipes: "recipes-to-grocery-list/",
  quote: "instagram-quote-generator/",
} as const;

/** Search metadata for the Roblox portfolio page. */
export interface SeoConfig {
  /** Absolute origin the site is served from (used for canonical, OG and sitemap urls). */
  siteUrl: string;
  /** Portfolio page path under siteUrl, with a trailing slash. */
  path: string;
  /** <title> and social title; keep it at or under 60 characters. */
  title: string;
  /** Meta description; keep it at or under 160 characters. */
  description: string;
  /** Target search keywords, most important first. */
  keywords: readonly string[];
  /** Open Graph locale, e.g. en_US. */
  locale: string;
}

export interface PageSeo {
  /** Keep it at or under 60 characters. */
  title: string;
  /** Keep it at or under 160 characters. */
  description: string;
}

export type ToolIcon = "roblox" | "recipes" | "quote";

export interface ToolLink {
  title: string;
  /** One-line summary under the title; keep it at or under 60 characters. */
  description: string;
  /** Page path under the site root, with a trailing slash. */
  path: string;
  icon: ToolIcon;
}

export interface LandingConfig {
  /** Full name shown as the heading. */
  name: string;
  /** One-line summary shown under the name. */
  tagline: string;
  /** Linked with the LinkedIn logo next to the name. */
  linkedinUrl: string;
  /** Photo file under public/, relative to the site root. */
  headshot: string;
  /** Link blocks, top to bottom; each is also listed in the sitemap. */
  links: readonly ToolLink[];
  seo: PageSeo;
}

export interface RecipesConfig {
  /** Page path under the site root, with a trailing slash. */
  path: string;
  seo: PageSeo;
}

export interface QuoteSeo extends PageSeo {
  /** Target search keywords, most important first. */
  keywords: readonly string[];
  /** Social preview image under public/, relative to the site root. */
  image: string;
}

export interface QuoteConfig {
  /** Page path under the site root, with a trailing slash. */
  path: string;
  seo: QuoteSeo;
}

export interface PricingConfig {
  /** USD per hour for small, hourly projects. */
  hourlyRateUsd: number;
}

export interface SiteConfig {
  availability: AvailabilityStatus;
  /** Roblox user id; the avatar headshot is fetched from this at build/dev time. */
  robloxUserId: number;
  /** One-line summary shown under the name on the home page. */
  tagline: string;
  profile: Profile;
  contact: ContactDetails;
  paymentMethods: readonly string[];
  pricing: PricingConfig;
  /** Comments from clients, shown in the Testimonials section above Pricing. */
  testimonials: readonly Testimonial[];
  /** Page the testimonials were taken from. */
  testimonialsSourceUrl: string;
  /** Preferred tech stack shown in the Technologies used section, grouped by purpose. */
  stack: readonly StackGroup[];
  /** Games shown in the My Games section; name, stats and thumbnail are fetched live.
   * Shown most visited first; list order only matters until visits load or for ties. */
  games: readonly GameEntry[];
  /** Toggle for the Other Work section; when false the section is hidden entirely. */
  showOtherWork: boolean;
  /** Non-game work (UI/tooling for clients), shown in the Other Work section. */
  otherWork: readonly OtherWorkEntry[];
  /** Communities whose member counts are fetched live and totalled in About Me. */
  communities: readonly CommunityEntry[];
  seo: SeoConfig;
  /** The site root: a vertical card of links to each project. */
  landing: LandingConfig;
  recipes: RecipesConfig;
  quote: QuoteConfig;
  analytics: {
    /** Google Tag Manager container loaded on every page in production builds. */
    gtmContainerId: string;
  };
}

export const siteConfig: SiteConfig = {
  availability: "open",
  robloxUserId: 81878687,
  tagline: `Full-stack developer with ${yearsOfExperience}+ YoE creating fun, engaging ROBLOX games`,
  profile: {
    username: "DemonLexe",
    careerStartYear: CAREER_START_YEAR,
    bio:
      "Hey there! I'm Lexi, a full-stack Roblox developer. I've released 5 games (detailed below) " +
      "and delivered commissions for 10+ clients, including two long-term roles as Head Developer. " +
      "I started at 13 writing Luau scripts for cafe games, moved on to building for other groups, " +
      "and grew into developing full games of my own. Like many others in the field, I use AI " +
      "responsibly to code faster, checking my work and playtesting thoroughly as always. I'm open to commissions of any size and have " +
      "experience with nearly every kind of system: inventories, simulator mechanics, NPC " +
      "pathfinding, vehicles, UI, and much more.",
    bioContact:
      "Message me with details about your project and I'll let you know if it's a fit!",
    timezone: "PST (West Coast USA)",
    skills: [
      { name: "Frontend programming", kind: "programming" },
      { name: "Backend programming", kind: "programming" },
      { name: "Web programming", kind: "programming" },
      { name: "UI design", kind: "other" },
      { name: "Basic modelling", kind: "other" },
      { name: "Social media", kind: "other" },
      { name: "Basic animation", kind: "other" },
      { name: "Project management", kind: "other" },
    ],
  },
  contact: {
    // TODO: replace with the real Discord user ID (numeric snowflake).
    discordUserId: "554429973302214666",
    robloxUsername: "DemonLexe",
    githubUsername: "demonlexe",
  },
  paymentMethods: ["Robux", "PayPal (USD)"],
  pricing: { hourlyRateUsd: 30 },
  testimonials: [
    {
      author: "moslugs",
      quote: [
        "Hello everyone,",
        "If you are reading this comment, you guys should most definitely give DemonLexe a chance. She is one of the dedicated programmers I know on the ROBLOX DevForum, and I can assure you she is able to get the job done. She currently works for me with Valley Community High School alongside two other developers and serves as the Board of Development & Head Developer. Her work is worth it.",
      ],
    },
    {
      author: "TelMemes",
      quote: [
        "Extremely skilled and affordable. Hiring her for your game/group is literally a steal, knowing you’ll get work worth way beyond her prices.",
      ],
    },
    {
      author: "SamIsAcidic",
      quote: [
        "Massive vouch from me.",
        "If you’re looking for someone who knows what they’re doing, and who can complete a job quickly while keeping you updated, Lexi is the person to go to. Lexi demonstrated her overwhelming knowledge of Roblox LUA when they were programming a custom backpack/toolbar UI for me, and it turned out just as I wanted it, if not better.",
      ],
      rating: 5,
    },
  ],
  testimonialsSourceUrl:
    "https://devforum.roblox.com/t/open-demonlexes-portfolio-scriptingui/577664",
  stack: [
    {
      category: "Workflow",
      tools: [
        {
          name: "Rojo",
          url: "https://rojo.space",
          description: "Syncs files into Studio",
        },
        {
          name: "Roblox Studio",
          url: "https://create.roblox.com/docs/studio",
          description: "Build, test, publish",
        },
      ],
    },
    {
      category: "Languages",
      tools: [
        {
          name: "Luau",
          url: "https://luau.org",
          description: "Roblox's scripting language",
        },
        {
          name: "roblox-ts",
          url: "https://roblox-ts.com",
          description: "TypeScript compiled to Luau",
        },
      ],
    },
    {
      category: "Frontend",
      tools: [
        {
          name: "@rbxts/react",
          url: "https://www.npmjs.com/package/@rbxts/react",
          description: "React for in-game UI",
        },
      ],
    },
    {
      category: "UI design",
      tools: [
        {
          name: "Figma",
          url: "https://www.figma.com",
          description: "Interface design",
        },
      ],
    },
    {
      category: "Animation",
      tools: [
        {
          name: "Animation Editor",
          url: "https://create.roblox.com/docs/animation/using",
          description: "Built-in animation tool",
        },
      ],
    },
    {
      category: "Networking",
      tools: [
        {
          name: "Knit",
          url: "https://sleitnick.github.io/Knit/",
          description: "Services and networking",
        },
        {
          name: "Proton",
          url: "https://github.com/Sleitnick/rbxts-proton",
          description: "Game code structure, networking",
        },
      ],
    },
    {
      category: "Data",
      tools: [
        {
          name: "ProfileStore",
          url: "https://devforum.roblox.com/t/profilestore-save-your-player-data-easy-datastore-module/3190543",
          description: "Session-locked player data saving",
        },
      ],
    },
    {
      category: "Package management",
      tools: [
        {
          name: "Wally",
          url: "https://wally.run",
          description: "Roblox package manager",
        },
      ],
    },
    {
      category: "Version control",
      tools: [
        {
          name: "GitHub",
          url: "https://github.com",
          description: "Code hosting and history",
        },
      ],
    },
    {
      category: "Project management",
      tools: [
        {
          name: "GitHub Projects",
          url: "https://docs.github.com/en/issues/planning-and-tracking-with-projects",
          description: "Planning and tracking work",
        },
      ],
    },
  ],
  games: [
    // Pick a Gear Tower
    { placeId: 85115018573521 },
    // Clean a Beach
    { placeId: 125204338128040 },
    // Retro SLAP
    { placeId: 135717480652890 },
    // Cook Away
    { placeId: 6829025363 },
    // Escape The Dark Forest Obby
    { placeId: 5036935449 },
  ],
  showOtherWork: false,
  otherWork: [
    {
      title: "Appointment System",
      client: {
        name: "Valley Community High School",
        groupId: 2768830,
        url: "https://www.roblox.com/communities/2768830/Valley-Community-High-School",
      },
      videos: [
        {
          label: "Student side",
          file: "videos/appointment-system-student.mp4",
        },
        {
          label: "Teacher side",
          file: "videos/appointment-system-teacher.mp4",
        },
      ],
    },
  ],
  communities: [
    // HexPlum
    { groupId: 6323399 },
    // CastawayStudios (owns Clean a Beach)
    { groupId: 10804046 },
  ],
  seo: {
    siteUrl: "https://demonlexe.github.io/",
    path: PAGE_PATHS.portfolio,
    title: "DemonLexe | Roblox Developer for Hire",
    description: `Hire DemonLexe, a full-stack Roblox developer with ${yearsOfExperience}+ years of experience building engaging games, scripts, UI and backend systems.`,
    keywords: [
      "Roblox developer",
      "Roblox scripter",
      "hire Roblox developer",
      "Roblox game developer",
      "Roblox developer for hire",
      "full-stack Roblox developer",
      "Roblox portfolio",
      "Roblox scripting",
      "Luau",
      "Roblox UI design",
      "Roblox backend developer",
      "DemonLexe",
    ],
    locale: "en_US",
  },
  landing: {
    name: "Alexis Kaufman",
    tagline: "Full-stack developer",
    linkedinUrl: "https://www.linkedin.com/in/alexiskau",
    headshot: "alexis-headshot.jpg",
    links: [
      {
        title: "Roblox Portfolio",
        description: "Games, pricing, and contact for commissions",
        path: PAGE_PATHS.portfolio,
        icon: "roblox",
      },
      {
        title: "Recipes → Grocery List",
        description: "Combine recipes into one shopping list",
        path: PAGE_PATHS.recipes,
        icon: "recipes",
      },
      {
        title: "Instagram Quote Generator",
        description: "Square quote images with photo backgrounds",
        path: PAGE_PATHS.quote,
        icon: "quote",
      },
    ],
    seo: {
      title: "Alexis Kaufman | Full-stack Developer",
      description:
        "Projects and tools by Alexis Kaufman, a full-stack developer: a Roblox game development portfolio plus web tools like Recipes to Grocery List.",
    },
  },
  recipes: {
    path: PAGE_PATHS.recipes,
    seo: {
      title: "Recipes to Grocery List Calculator | DemonLexe",
      description:
        "Paste several recipes and get one combined grocery list with totals, plus a ready-made AI prompt that sorts it by store section.",
    },
  },
  quote: {
    path: PAGE_PATHS.quote,
    seo: {
      title: "Free Instagram Quote Generator | 1080x1080 Quote Maker",
      description:
        "Free Instagram quote maker: type a quote, pick a font and a free photo background, and download a 1080x1080 quote image. No sign-up, no watermark.",
      keywords: [
        "instagram quote generator",
        "quote maker",
        "quote image generator",
        "instagram post maker",
        "quote picture maker",
        "free quote generator",
        "quote on photo",
        "1080x1080 image",
      ],
      image: "quote/og-image.png",
    },
  },
  analytics: {
    gtmContainerId: "GTM-58H835CX",
  },
};
