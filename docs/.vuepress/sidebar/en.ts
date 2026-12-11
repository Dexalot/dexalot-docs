import fs from "node:fs";
import path from "node:path";
import { sidebar } from "vuepress-theme-hope";

const contractsBaseDir = path.resolve(process.cwd(), "docs/en/contracts");

const getContractFiles = (
  subDir = "",
  exclude: string[] = []
): { text: string; link: string }[] => {
  const dirPath = subDir ? path.join(contractsBaseDir, subDir) : contractsBaseDir;
  if (!fs.existsSync(dirPath)) {
    throw new Error(`Contracts directory not found: ${dirPath}`);
  }
  return fs
    .readdirSync(dirPath)
    .filter((file) => file.endsWith(".md") && file !== "README.md" && !exclude.includes(file))
    .map((file) => file.replace(/\.md$/, ""))
    .sort()
    .map((name) => ({ text: name, link: name }));
};

export const enSidebarConfig = sidebar({
  "/": [
    {
      text: "Articles",
      icon: "book-reader",
      collapsible: true,
      link: "/en/articles/",
      prefix: "/en/articles",
      children: [
        {
          text: "OmniVaults",
          icon: "wallet",
          link: "omnivaults/",
        },
        {
          text: "Yield Vaults",
          icon: "wallet",
          link: "yieldvaults/",
        },
        {
          text: "Liquid Staking",
          icon: "wallet",
          link: "lst/",
        },
        {
          text: "Dexalot L1 Intro",
          icon: "book-open",
          link: "subnet/",
        },
        {
          text: "Dexalot L1 Guide",
          icon: "book-open",
          link: "guide/",
        },
        {
          text: "Dexalot x LayerZero",
          icon: "book-open",
          link: "layerzero/",
        },
        {
          text: "Asset Balance Snapshot",
          icon: "book-open",
          link: "abs/",
        },
        {
          text: "Dexalot Discovery",
          icon: "book-open",
          link: "discovery/",
        },
        {
          text: "Dexalot's Sample Bot",
          icon: "book-open",
          link: "samplebot/",
        },
        {
          text: "Dexalot Trading Cup",
          icon: "book-open",
          link: "cup/",
        },
        {
          text: "Litepaper",
          icon: "book-open",
          link: "litepaper/",
        },
        {
          text: "Token Conversion",
          icon: "book-open",
          link: "tokenconversion/",
        },
      ],
    },

    {
      text: "Tutorials",
      icon: "mortar-board",
      collapsible: true,
      link: "/en/tutorials/",
      prefix: "/en/tutorials/",
      children: [
        {
          text: "Dexalot L1 Intro",
          icon: "play",
          link: "howtouse/",
        },
        {
          text: "Dexalot L1 Testing",
          icon: "play",
          link: "howtotest/",
        },
        {
          text: "Run a Dexalot L1 Node",
          icon: "book-open",
          link: "runanode/",
        },
        {
          text: "Metamask Install",
          icon: "play",
          link: "metamaskuse/",
        },
        {
          text: "Pending Transaction Help",
          icon: "play",
          link: "recovrmmtxn/",
        },
      ],
    },

    {
      text: "Incentives",
      icon: "trophy",
      link: "/en/DIP",
    },

    {
      text: "Annual Percentage Yield",
      icon: "percentage",
      link: "/en/APY",
    },

    {
      text: "Trading Fees & Discounts",
      icon: "dollar",
      link: "/en/TradingFeeDiscounts",
    },

    {
      text: "Smart Contracts",
      icon: "code",
      collapsible: true,
      link: "/en/contracts/",
      prefix: "/en/contracts/",
      children: [
        {
          text: "Main Contracts",
          icon: "file-code",
          collapsible: true,
          children: getContractFiles("", ["Errors.md"]),
        },
        {
          text: "OmniVaults",
          icon: "file-code",
          prefix: "vaults/",
          link: "/en/contracts/vaults/",
          collapsible: true,
          children: getContractFiles("vaults"),
        },
        {
          text: "Yield Adapters",
          icon: "file-code",
          prefix: "yieldAdapters/",
          link: "/en/contracts/yieldAdapters/",
          collapsible: true,
          children: getContractFiles("yieldAdapters"),
        },
        {
          text: "Libraries",
          icon: "file-code",
          prefix: "library/",
          link: "/en/contracts/library/",
          collapsible: true,
          children: getContractFiles("library"),
        },
        {
          text: "Interfaces",
          icon: "file-code",
          prefix: "interfaces/",
          link: "/en/contracts/interfaces/",
          collapsible: true,
          children: getContractFiles("interfaces"),
        },
        {
          text: "Bridge Apps",
          icon: "file-code",
          prefix: "bridgeApps/",
          link: "/en/contracts/bridgeApps/",
          collapsible: true,
          children: getContractFiles("bridgeApps"),
        },
        {
          text: "Error Codes",
          icon: "file-code",
          link: "Errors",
        },
      ],
    },

    {
      text: "Trading API",
      icon: "link",
      prefix: "/en/apiv2/",
      link: "/en/apiv2/",
      collapsible: true,
      children: [
        {
          text: "RestApi",
          link: "RestApi",
        },
        {
          text: "Websocket",
          link: "Websocket",
        },
        {
          text: "SimpleSwap",
          link: "SimpleSwap",
        },
      ],
    },

    {
      text: "Legal",
      icon: "gavel",
      link: "/en/legal/",
      prefix: "/en/legal/",
      collapsible: true,
      children: [
        {
          text: "License",
          icon: "file",
          link: "License",
        },
        {
          text: "Privacy Policy",
          icon: "file",
          link: "PrivacyPolicy",
        },
        {
          text: "Terms and Conditions",
          icon: "file",
          link: "TermsAndConditions",
        },
      ],
    },

    {
      text: "Contact",
      icon: "envelope",
      link: "/en/Contact",
    },

    {
      text: "About",
      icon: "circle-info",
      link: "/en/About",
    },
  ],
});