"use client";
import React, { useState } from "react";
import { Box, Button, Stack, Typography, Alert } from "@mui/material";
import { alpha } from "@mui/material/styles";
import BackupIcon from "@mui/icons-material/Backup";
import dayjs from "dayjs";
import toast from "react-hot-toast";
import { colors, gradients, themedCardSx } from "../../themeStyles";
import { buildWorkbook, fetchAllRecords, recordCounts } from "./backupWorkbook";

/** One button: every transaction, note and investment record from both backends, as an Excel file MoneyMgr v2 can import. */
export default function MoveToV2Card() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState(null);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const [records, XLSX] = await Promise.all([
        fetchAllRecords({ moneyUrl: process.env.NEXT_PUBLIC_API_URL, stockApiUrl: process.env.NEXT_PUBLIC_API_URL_STOCK_CAPITAL }),
        import("xlsx"), // loaded only when someone exports
      ]);
      XLSX.writeFile(buildWorkbook(XLSX, records), `moneymgr-backup-${dayjs().format("YYYYMMDD-HHmm")}.xlsx`);
      const counts = recordCounts(records);
      setDone(counts);
      toast.success("Backup downloaded");
    } catch (e) {
      setError(e.message);
      toast.error("Backup failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ ...themedCardSx, width: "100%", mb: { xs: 3, sm: 4 }, p: { xs: 2, sm: 3 }, borderRadius: { xs: 2, sm: 4 } }}>
      <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ xs: "stretch", md: "center" }} justifyContent="space-between">
        <Box>
          <Typography variant="h6" fontWeight={800}>Move to the new MoneyMgr</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 620 }}>
            Downloads <b>everything</b> as one Excel file (one sheet each): all transactions, categories, currencies, notes, stock trades and investment records
            (stock, coin, SIP and SSF capital). In the new MoneyMgr, open <b>Import → Restore from old app</b> and choose this file.
            Importing the same file twice never creates duplicates.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<BackupIcon />}
          onClick={download}
          disabled={busy}
          sx={{ flexShrink: 0, py: 1.3, px: 3, borderRadius: "999px", textTransform: "none", fontWeight: 700, background: gradients.primary, boxShadow: `0 8px 20px ${alpha(colors.primaryDark, 0.35)}` }}
        >
          {busy ? "Preparing backup…" : "Download Excel backup"}
        </Button>
      </Stack>
      {done && (
        <Alert severity="success" sx={{ mt: 2 }}>
          Saved {done.transactions.toLocaleString()} transactions, {done.categories.toLocaleString()} categories, {done.currencies.toLocaleString()} currencies, {done.notes.toLocaleString()} notes and {done.investments.toLocaleString()} investment records.
        </Alert>
      )}
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
    </Box>
  );
}
