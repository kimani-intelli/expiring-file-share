import type { ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

export const UploadIcon = () => (
  <Icon>
    <path d="M10 13V3M5.5 7.5L10 3l4.5 4.5M3 13v4h14v-4" />
  </Icon>
);

export const BackIcon = () => (
  <Icon>
    <path d="M16 10H4M9 4.5L3.5 10L9 15.5" />
  </Icon>
);

export const DownloadIcon = () => (
  <Icon>
    <path d="M10 3v10M5.5 8.5L10 13l4.5-4.5M3 13v4h14v-4" />
  </Icon>
);

export const CopyIcon = () => (
  <Icon>
    <path d="M7 7h10v10H7zM13 4V3H3v10h1" />
  </Icon>
);

export const CheckIcon = () => (
  <Icon>
    <path d="M4 10.5l4 4 8-9" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon>
    <path d="M3 5h14M8 5V3h4v2M5 5l1 12h8l1-12" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M10 4v12M4 10h12" />
  </Icon>
);
