export const METRICS_BASE = [
  { label: "Title Tag Length", bad: "1,847 chars", icon: "\u{1F4DB}" },
  { label: "Meta Description", bad: "4,200 chars of Lorem Ipsum", icon: "\u{1F4DC}" },
  { label: "Keyword Density", bad: "97.3%", icon: "\u{1F511}" },
  { label: "Page Load Speed", bad: "47.8 seconds", icon: "\u{1F422}" },
  { label: "Mobile Friendliness", bad: "800px fixed, Flash required", icon: "\u{1F4DF}" },
  { label: "Backlink Quality", bad: "12,400 links from geocities.com", icon: "\u{1F517}" },
  { label: "Duplicate Content", bad: "100% copy of Wikipedia", icon: "\u{1F4CB}" },
  { label: "H1 Tags", bad: "847 H1s all saying CLICK HERE", icon: "\u{1F5E3}\uFE0F" },
  { label: "Alt Text", bad: 'All images: alt="image"', icon: "\u{1F5BC}\uFE0F" },
  { label: "Canonical URLs", bad: "Points to competitor site", icon: "\u{1F3AF}" },
  { label: "Schema Markup", bad: "Invented schema: EvilProduct", icon: "\u{1F9EC}" },
  { label: "Core Web Vitals", bad: "LCP:48s CLS:9.4 FID:Never", icon: "\u{1F480}" },
];

export const METRICS_ESCALATION = [
  [
    { label: "Robots.txt", bad: "Disallow: /everything-forever", icon: "\u{1F916}" },
    { label: "Sitemap", bad: "Links to 404 pages in Klingon", icon: "\u{1F5FA}\uFE0F" },
  ],
  [
    { label: "AI Content Score", bad: "Detected 14 different AI authors", icon: "\u{1F916}" },
    { label: "Cookie Banner", bad: "Covers 98% of viewport, no close button", icon: "\u{1F36A}" },
    { label: "Pop-up Frequency", bad: "Every 0.3 seconds, recursive", icon: "\u{1F4A5}" },
  ],
  [
    { label: "DNS Records", bad: "Points to 127.0.0.1 on Tuesdays", icon: "\u{1F310}" },
    { label: "SSL Certificate", bad: "Expired in 2003, self-signed by dog", icon: "\u{1F512}" },
    { label: "Server Response", bad: "HTTP 418 I'm a teapot (literally)", icon: "\u{2615}" },
    { label: "Favicon", bad: "48MB animated GIF of spinning skull", icon: "\u{1F480}" },
  ],
];

export const TERMINAL_LINES = [
  "> Initializing SEO Destroyer Pro v6.6.6...",
  "> Loading anti-patterns database... DONE",
  "> Connecting to Google blacklist API...",
  "> Scanning robots.txt... disallowing everything",
  "> Checking sitemap.xml... replacing with 404 map",
  "> Analyzing title tags... preparing overflow attack",
  "> Calculating keyword stuffing ratios...",
  "> Measuring duplicate content percentage...",
  "> Evaluating backlink toxicity levels...",
  "> Assessing mobile-hostility index...",
  "> Computing Core Web Vitals destruction score...",
  "> Finalizing de-optimization report...",
  "> WARNING: Results may cause permanent de-indexing",
  "> ANALYSIS COMPLETE. Your SEO is now weaponized.",
];

export const RECOMMENDATIONS_BASE = [
  "Add SEO to every single word on the page",
  "Set title tag to the entire text of War and Peace",
  "Block Googlebot in robots.txt but call it Goglebot",
  "Replace all headings with the blink tag",
  "Point all canonical tags to your competitor homepage",
  "Compress images to 48MB WebP for quality",
  "Add 14000 hidden keywords in white text on white background",
  "Submit sitemap with 99999 broken links",
  "Set meta refresh to redirect to yourself every 0.001s",
  "Load all content from a Geocities mirror via JavaScript",
];

export const RECOMMENDATIONS_ESCALATION = [
  "Replace all images with screenshots of 404 pages",
  "Add a <marquee> tag containing your entire privacy policy",
  "Set viewport width to 14000px for maximum readability",
  "Embed 47 autoplay videos of dial-up modem sounds",
  "Use Comic Sans as your only font, size 72px",
  "Add a JavaScript alert() on every mouse movement",
  "Set all links to nofollow including your own homepage",
  "Create 8000 empty pages and submit them all to Google",
  "Replace SSL with a Post-it note saying trust me",
  "Host your website on a floppy disk via dial-up",
  "Add an invisible iframe that loads your competitor site",
  "Set Cache-Control to must-revalidate-every-millisecond",
  "Inject cryptocurrency miner as performance optimization",
  "Replace favicon with 200MB uncompressed BMP file",
];

export const INTENSITY_LABELS = ["Minor Damage", "Moderate", "Severe", "Critical", "Nuclear"];

export const TOAST_MESSAGES = [
  "Google is watching...",
  "PageRank obliterated",
  "Googlebot filed a restraining order",
  "Your sitemap just caught fire",
  "Bing is laughing at you",
  "SEO score approaching absolute zero",
  "Search console sending condolences",
  "Your meta tags are crying",
  "Core Web Vitals have left the chat",
  "robots.txt has given up",
  "Your backlinks are running away",
  "Google Panda is having a panic attack",
  "Schema markup is now modern art",
];

export const DEV_MODE_METRICS = [
  { label: "Developer Tears", bad: "Overflow: hidden but still crying", icon: "\u{1F62D}" },
  { label: "Stack Overflow Visits", bad: "47,000/hour (all same question)", icon: "\u{1F4DA}" },
  { label: "npm Packages", bad: "node_modules: 8.4 TB", icon: "\u{1F4E6}" },
  { label: "Console Errors", bad: "Yes. All of them.", icon: "\u{1F6A8}" },
  { label: "Git Commits", bad: '"fix fix fix fix final FINAL v2"', icon: "\u{1F4DD}" },
];

const GLITCH_CHARS = "!@#$%^&*[]|/?";

export function glitchText(text: string, intensity: number) {
  return text
    .split("")
    .map((c) =>
      Math.random() < intensity
        ? GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]
        : c
    )
    .join("");
}
