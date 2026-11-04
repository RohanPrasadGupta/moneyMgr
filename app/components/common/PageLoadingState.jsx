"use client";

import React from "react";
import { Box, CircularProgress, Typography } from "@mui/material";
import { colors } from "../../themeStyles";

const PRESETS = {
  page: { size: 48, minHeight: 400, gap: 2, showMessage: true },
  section: { size: 36, minHeight: 260, gap: 1.5, showMessage: false },
  inline: { size: 32, minHeight: undefined, gap: 0, showMessage: false, py: 3 },
};

/**
 * Unified loading UI for full pages, chart sections, and compact panels.
 */
const PageLoadingState = ({
  message = "Loading...",
  variant = "page",
  minHeight,
  size,
  showMessage,
  sx,
}) => {
  const preset = PRESETS[variant] || PRESETS.page;
  const spinnerSize = size ?? preset.size;
  const resolvedMinHeight = minHeight ?? preset.minHeight;
  const shouldShowMessage = showMessage ?? preset.showMessage;

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        gap: preset.gap,
        ...(resolvedMinHeight != null ? { minHeight: resolvedMinHeight } : {}),
        ...(preset.py != null ? { py: preset.py } : {}),
        ...sx,
      }}
    >
      <CircularProgress size={spinnerSize} sx={{ color: colors.primary }} />
      {shouldShowMessage && message ? (
        <Typography variant="body1" sx={{ color: "text.secondary", textAlign: "center" }}>
          {message}
        </Typography>
      ) : null}
    </Box>
  );
};

export default PageLoadingState;
