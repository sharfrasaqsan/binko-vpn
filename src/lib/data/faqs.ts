import type { FaqItem } from "@/lib/seo";

export const HOME_FAQS: FaqItem[] = [
  {
    question: "What is VLESS + Reality and why does Binko VPN use it?",
    answer:
      "VLESS + Reality is a modern stealth VPN protocol that disguises your encrypted tunnel as standard HTTPS traffic on Port 443. Binko uses XTLS-Vision with Reality to prevent deep-packet inspection throttling, delivering sub-40ms Singapore routing and near-native ISP speeds.",
  },
  {
    question: "Does Binko VPN work on SLT, Dialog, Mobitel, Hutch, and Airtel?",
    answer:
      "Yes, Binko VPN offers dedicated plans tuned for SLT Fibre, Dialog, Mobitel, Hutch, and Airtel networks in Sri Lanka. Each package uses pre-configured SNI and Port 443 Reality routing so you can connect reliably across mobile data and home broadband.",
  },
  {
    question: "How do I pay via LKR bank transfer in Sri Lanka?",
    answer:
      "Select any plan on the pricing page, transfer the exact LKR amount to our displayed Sri Lankan bank account, and include your 6-character remark code. Upload a screenshot or PDF of your bank receipt on the checkout page to submit your order.",
  },
  {
    question: "How fast is VPN activation after uploading my bank slip?",
    answer:
      "Most bank transfer orders are verified and provisioned within 5 to 30 minutes during active hours. Once approved by our team, your Subscription URL, Direct VLESS link, and QR code appear automatically inside your Binko Dashboard.",
  },
  {
    question: "How can I check my live GB data usage and expiry date?",
    answer:
      "Log in to your Binko Dashboard to view real-time upload, download, remaining GB quota, and exact days left. Telemetry syncs directly with our Singapore 3X-UI edge nodes so you always see accurate consumption without guessing.",
  },
  {
    question: "Which apps does Binko VPN support on Android, iOS, Windows, and macOS?",
    answer:
      "Binko supports Hiddify and v2rayNG on Android, Streisand, Shadowrocket, and Hiddify on iPhone or iPad, and Hiddify or v2rayN on Windows and macOS. Setup takes under 60 seconds by scanning your Dashboard QR code or pasting your Subscription URL.",
  },
  {
    question: "What is the difference between a Subscription URL and a Direct VLESS link?",
    answer:
      "A Subscription URL automatically fetches updated server configs and renewals whenever you tap Update Subscription in your app. A Direct VLESS link imports a single static node URI, making Subscription URLs the recommended choice for effortless long-term use.",
  },
  {
    question: "Can I renew my VPN plan without losing my existing app setup?",
    answer:
      "Yes, clicking Renew Plan from your Dashboard extends your active subscription's expiry date and refreshes your GB quota on the exact same VPN link. You do not need to re-scan QR codes or reconfigure your devices after renewing.",
  },
];

export const GUIDE_TROUBLESHOOTING_FAQS: FaqItem[] = [
  {
    question: "Connected to VPN, but websites or apps won't load?",
    answer:
      "First, make sure your active Sri Lankan ISP data/social bundle matches the Binko plan you purchased. Then set your device date & time to Automatic, tap 'Update Subscription' in your VPN app, and reconnect.",
  },
  {
    question: "How can I check or improve slow VPN speeds?",
    answer:
      "Run a quick latency test inside Hiddify or v2rayNG and pick the lowest-ping SG node. If you're on Windows/macOS, try switching between System Proxy and TUN Mode, or toggle airplane mode on mobile to grab a fresh tower IP.",
  },
  {
    question: "How do I install the Binko web app (PWA) on my phone?",
    answer:
      "Open purchase-binko.com.lk in Chrome (Android) and tap 'Install App' on the banner or browser menu. On iPhone Safari, tap the Share icon at the bottom and select 'Add to Home Screen' for one-tap access to live GB usage.",
  },
  {
    question: "Can I move my VPN link to a new phone or laptop?",
    answer:
      "Yes. Simply log in to your Binko Dashboard on the new device, copy your Subscription Link (or scan the QR code), and remove the profile from your old device so you stay within your concurrent device limit.",
  },
];
