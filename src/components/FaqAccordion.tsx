"use client";

import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";

const FAQS = [
  {
    question: "How fast is Binko VPN for Sri Lanka & regional traffic?",
    answer:
      "Binko routes traffic through high-capacity Singapore edge nodes with direct regional peering and VLESS + Reality transport. Most users experience sub-40ms latency and near-native ISP speeds for 4K streaming, calls, and gaming.",
  },
  {
    question: "How many devices can I connect on one subscription?",
    answer:
      "Each plan specifies its concurrent device limit (typically 2 to 6 devices). You can import your subscription link on Android, iPhone, Windows, and macOS and use them simultaneously up to your plan's limit.",
  },
  {
    question: "How long does bank transfer verification take?",
    answer:
      "Once you upload your bank transfer slip on the checkout page, our team verifies it promptly—usually within 5 to 30 minutes during active hours. As soon as it is approved, your VLESS link and QR code appear automatically in your Dashboard.",
  },
  {
    question: "Can I renew my existing VPN link without re-importing it?",
    answer:
      "Yes! When you renew from your Dashboard or visit a plan checkout with ?renew=<subscriptionId>, your existing VPN link stays exactly the same—we simply extend its expiry date and reset or top up your data quota.",
  },
];

export default function FaqAccordion() {
  return (
    <Stack spacing={1.5}>
      {FAQS.map((faq) => (
        <Accordion
          key={faq.question}
          disableGutters
          sx={{
            bgcolor: "background.paper",
            border: "1px solid",
            borderColor: "divider",
            borderRadius: "12px !important",
            "&:before": { display: "none" },
            overflow: "hidden",
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreRoundedIcon sx={{ color: "primary.main" }} />}
            sx={{ px: 3, py: 1 }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {faq.question}
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 3, pb: 2.5, pt: 0 }}>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ lineHeight: 1.7 }}
            >
              {faq.answer}
            </Typography>
          </AccordionDetails>
        </Accordion>
      ))}
    </Stack>
  );
}
