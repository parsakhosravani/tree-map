import type { TreemapNode } from "../lib/squarify";

export const companyBudget: TreemapNode = {
  name: "Company Overview",
  children: [
    {
      name: "Product Development",
      children: [
        {
          name: "Software",
          children: [
            { name: "Web Apps", value: 30 },
            { name: "Mobile Apps", value: 25 },
            { name: "Desktop Apps", value: 20 },
            { name: "Cloud Services", value: 35 },
          ],
        },
        {
          name: "Hardware",
          children: [
            { name: "Processors", value: 40 },
            { name: "Memory Chips", value: 30 },
            { name: "Sensors", value: 20 },
            { name: "Display Panels", value: 25 },
          ],
        },
      ],
    },
    {
      name: "Sales & Marketing",
      children: [
        {
          name: "Digital Marketing",
          children: [
            { name: "Social Media", value: 15 },
            { name: "SEO", value: 10 },
            { name: "Content Marketing", value: 12 },
            { name: "Email Campaigns", value: 8 },
          ],
        },
        {
          name: "Traditional Marketing",
          children: [
            { name: "TV Ads", value: 20 },
            { name: "Print Media", value: 10 },
            { name: "Radio", value: 5 },
            { name: "Outdoor", value: 8 },
          ],
        },
        { name: "Direct Sales", value: 50 },
      ],
    },
    {
      name: "Customer Support",
      children: [
        { name: "Phone Support", value: 30 },
        { name: "Email Support", value: 25 },
        { name: "Live Chat", value: 20 },
        { name: "Self-Service Portal", value: 15 },
      ],
    },
    {
      name: "Human Resources",
      children: [
        { name: "Recruitment", value: 20 },
        { name: "Training", value: 15 },
        { name: "Employee Relations", value: 10 },
        { name: "Payroll", value: 12 },
      ],
    },
    {
      name: "Finance",
      children: [
        { name: "Accounting", value: 25 },
        { name: "Budgeting", value: 20 },
        { name: "Investment", value: 30 },
        { name: "Auditing", value: 15 },
      ],
    },
  ],
};

/** Approximate bundle size (KB) of a typical Next.js app, by package. */
export const bundleSize: TreemapNode = {
  name: "Bundle",
  children: [
    {
      name: "react-dom",
      children: [
        { name: "client", value: 128 },
        { name: "server", value: 42 },
        { name: "shared", value: 9 },
      ],
    },
    {
      name: "next",
      children: [
        { name: "router", value: 38 },
        { name: "image", value: 14 },
        { name: "link", value: 6 },
        { name: "head", value: 3 },
        { name: "runtime", value: 27 },
      ],
    },
    {
      name: "app",
      children: [
        { name: "pages", value: 34 },
        { name: "components", value: 52 },
        { name: "hooks", value: 8 },
        { name: "utils", value: 11 },
        { name: "styles", value: 17 },
      ],
    },
    {
      name: "vendors",
      children: [
        { name: "date-fns", value: 24 },
        { name: "zod", value: 13 },
        { name: "clsx", value: 1 },
        { name: "swr", value: 11 },
      ],
    },
    { name: "polyfills", value: 19 },
  ],
};

/** An illustrative laptop disk (GB), four levels deep. */
export const diskUsage: TreemapNode = {
  name: "Macintosh HD",
  children: [
    {
      name: "Users",
      children: [
        {
          name: "alex",
          children: [
            {
              name: "Movies",
              children: [
                { name: "Holiday 2025.mov", value: 38 },
                { name: "Screen recordings", value: 14 },
                { name: "Exports", value: 22 },
              ],
            },
            {
              name: "Photos Library",
              children: [
                { name: "Originals", value: 61 },
                { name: "Thumbnails", value: 6 },
                { name: "Database", value: 2 },
              ],
            },
            {
              name: "Developer",
              children: [
                { name: "node_modules (all)", value: 27 },
                { name: "Docker images", value: 33 },
                { name: "Xcode DerivedData", value: 19 },
                { name: "Repos", value: 11 },
              ],
            },
            {
              name: "Documents",
              children: [
                { name: "Work", value: 8 },
                { name: "Personal", value: 4 },
                { name: "Scans", value: 3 },
              ],
            },
            { name: "Downloads", value: 17 },
            { name: "Music", value: 12 },
          ],
        },
        { name: "Shared", value: 3 },
      ],
    },
    {
      name: "Applications",
      children: [
        { name: "Xcode", value: 14 },
        { name: "Adobe", value: 11 },
        { name: "Games", value: 24 },
        { name: "Browsers", value: 2 },
        { name: "Other apps", value: 9 },
      ],
    },
    {
      name: "System",
      children: [
        { name: "macOS", value: 16 },
        { name: "Caches", value: 7 },
        { name: "Swap & sleep image", value: 9 },
      ],
    },
    {
      name: "Library",
      children: [
        { name: "Caches", value: 8 },
        { name: "Application Support", value: 13 },
        { name: "Logs", value: 1 },
      ],
    },
  ],
};

export interface Sample {
  id: string;
  label: string;
  data: TreemapNode;
  format: (v: number) => string;
}

export const samples: Sample[] = [
  { id: "budget", label: "Company budget", data: companyBudget, format: (v) => `$${v.toLocaleString()}k` },
  { id: "bundle", label: "JS bundle", data: bundleSize, format: (v) => `${v.toLocaleString()} KB` },
  { id: "disk", label: "Disk usage", data: diskUsage, format: (v) => `${v.toLocaleString()} GB` },
];
