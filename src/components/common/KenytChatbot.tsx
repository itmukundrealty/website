"use client";

import { useEffect } from "react";

const KENYT_SCRIPT_SRC =
  "https://india.kenyt.ai/botapp/ChatbotUI/dist/js/bot-loader.js";

const KENYT_CLEANUP_SELECTORS = [
  'script[src*="bot-loader.js"]',
  'script[src*="kenyt.ai"]',
  'script[data-bot]',
  'script[id*="kenyt" i]',
  'iframe[src*="kenyt.ai"]',
  'iframe[src*="ChatbotUI"]',
  'iframe#kenytChatWindow',
  '#kenytChatBubble',
  '#kenytBubbleContainer',
  '#chatbox-container',
  '#kenytPoweredBy',
  '#kenytTextBubble',
  '#kenytWhatsappBubble',
  '#kenytFacebookBubble',
  '#kenytInstagramBubble',
  '#kenytPhoneBubble',
  '#kenytEmailBubble',
  '#messageWrapperBox',
  '#chatNowBtn',
  '#bubbleTail',
  '#krazorpay-btn',
  '#kcashfree-btn',
  '#kvgTitle',
  '[id*="kenyt" i]',
  '[class*="kenyt" i]',
  '[class*="kchannels"]',
  '[class*="kchannel"]',
  '[class*="kpopup"]',
  '[class*="kbubble"]',
  '[class*="kprimary-bg"]',
  '[class*="kprimary-border"]',
  '[class*="ksecondary-bg"]',
  '[class*="kconnectors"]',
  '[class*="kstrip"]',
  '[class*="kvg-"]',
  '[class*="chatWithUsMessage"]',
  'link[href*="kenyt.ai"]',
  'style[id*="kenyt" i]'
];

export function removeKenytChatbot() {
  if (typeof document === "undefined") return;

  KENYT_CLEANUP_SELECTORS.forEach((selector) => {
    try {
      document.querySelectorAll(selector).forEach((node) => {
        node.remove();
      });
    } catch {}
  });

  if (typeof window !== "undefined") {
    const keysToRemove = Object.keys(window).filter((key) =>
      key.toLowerCase().includes("kenyt") || key.toLowerCase().includes("botapp")
    );
    keysToRemove.forEach((key) => {
      try {
        Reflect.deleteProperty(window, key);
      } catch {}
    });

    const globalFns = [
      "closeWhatsAppWindow",
      "sendWhatsAppMessage",
      "handleWhatsAppKeyPress",
      "openEmailWindow",
      "closeEmailWindow",
      "openPhoneWindow",
      "closePhoneWindow",
      "kenyt_gtag"
    ];
    globalFns.forEach((fn) => {
      try {
        Reflect.deleteProperty(window, fn);
      } catch {}
    });
  }
}

interface KenytChatbotProps {
  botId: string;
}

export default function KenytChatbot({ botId }: KenytChatbotProps) {
  useEffect(() => {
    // 1. Clean up any previous bot instance
    removeKenytChatbot();

    // The cross-origin frame initially lays out an empty conversation.
    // Let it finish sizing before the first paint, with a fail-open timeout.
    document.body.dataset.loadingChat = "";
    let settle: number | undefined;
    let initialized = false;
    const reveal = () => {
      delete document.body.dataset.loadingChat;
      window.removeEventListener("message", onReady);
      document.removeEventListener("load", onLoad, true);
      window.clearTimeout(settle);
      window.clearTimeout(fallback);
    };
    // The document can load before the conversation data arrives. Only
    // accept the readiness signal from the active provider iframe.
    const onReady = (event: MessageEvent) => {
      if (initialized || event.origin !== "https://india.kenyt.ai") return;
      const frame = document.querySelector<HTMLIFrameElement>("iframe#kenytChatWindow");
      if (!frame?.contentWindow || event.source !== frame.contentWindow) return;
      let message = event.data;
      if (typeof message === "string") {
        try { message = JSON.parse(message); } catch { return; }
      }
      if (message?.type !== "kenytInitialize") return;
      initialized = true;
      window.clearTimeout(settle);
      settle = window.setTimeout(reveal, 220);
    };
    const onLoad = (event: Event) => {
      // Kenyt creates an empty frame before navigating to the chat URL.
      if (!initialized && event.target instanceof HTMLIFrameElement &&
          event.target.id === "kenytChatWindow" && event.target.src.startsWith("https://")) {
        window.clearTimeout(settle);
        // Also work with widget versions that omit the readiness signal.
        settle = window.setTimeout(reveal, 1600);
      }
    };
    const fallback = window.setTimeout(reveal, 6000);
    window.addEventListener("message", onReady);
    document.addEventListener("load", onLoad, true);

    // 2. Create the script element
    const script = document.createElement("script");
    script.id = `kenyt-chatbot-${botId}`;
    script.src = KENYT_SCRIPT_SRC;
    script.defer = true;
    script.fetchPriority = "low";
    script.type = "text/javascript";
    script.setAttribute("data-bot", botId);

    // 3. Inject into the DOM
    document.body.appendChild(script);

    // 4. Cleanup when navigating away or unmounting
    return () => {
      reveal();
      removeKenytChatbot();
    };
  }, [botId]);

  return null;
}
