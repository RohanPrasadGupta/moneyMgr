"use client";

import React, { useMemo, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  TextField,
  IconButton,
  CircularProgress,
  Alert,
  Stack,
  InputAdornment,
  MenuItem,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import HealthAndSafetyIcon from "@mui/icons-material/HealthAndSafety";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import PaymentsIcon from "@mui/icons-material/Payments";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import NotesIcon from "@mui/icons-material/Notes";
import DateRangeIcon from "@mui/icons-material/DateRange";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrencyQuery, getCurrencyMenuOptions } from "../../services/useCurrencyServices";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  colors,
  investmentChartColors,
  insetPanelSx,
  textFieldOutlinedSx,
} from "../../themeStyles";
import {
  InvestmentFormDialog,
  InvestmentDeleteDialog,
  InvestmentStatCard,
  accentFieldSx,
} from "./InvestmentFormUi";
import {
  createSsf,
  deleteSsf,
  ssfCapitalQueryKey,
  ssfCapitalSummaryQueryKey,
  updateSsf,
  useSsfCapitalQuery,
  useSsfCapitalSummaryQuery,
} from "../../services/useSsfCapitalServices";

const SSF_ACCENT = "#00695c";
const SSF_ACCENT_LIGHT = "#4db6ac";

const ssfFieldSx = accentFieldSx("success");

const emptyForm = () => ({
  amount: "",
  monthsPaid: "1",
  dateAdded: new Date().toISOString().split("T")[0],
  paidDate: new Date().toISOString().split("T")[0],
  currency: "NPR",
  notes: "",
});

const toDateInput = (value) => {
  if (!value) return "";
  return String(value).split("T")[0];
};

const formatCurrency = (amount, currency = "NPR") =>
  new Intl.NumberFormat("en-NP", {
    style: "currency",
    currency: currency || "NPR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const SsfFormFields = ({ formId, formData, onChange, onSubmit, currencies = [], previewTotal }) => (
  <Box component="form" id={formId} onSubmit={onSubmit}>
    <Stack spacing={3}>
      <Paper elevation={0} sx={{ ...insetPanelSx, p: { xs: 2, sm: 2.5 } }}>
        <Typography variant="overline" sx={{ color: "text.secondary", fontWeight: 700, letterSpacing: 1.2 }}>
          Contribution
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
          Per-month amount and how many months this payment covers
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Amount (per month)"
              name="amount"
              type="number"
              inputProps={{ min: 0, step: "any" }}
              value={formData.amount}
              onChange={onChange}
              required
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PaymentsIcon sx={{ fontSize: 20, color: SSF_ACCENT }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Typography variant="caption" fontWeight={700} sx={{ color: "text.secondary" }}>
                      {formData.currency || "NPR"}
                    </Typography>
                  </InputAdornment>
                ),
              }}
              sx={ssfFieldSx}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Months paid"
              name="monthsPaid"
              type="number"
              inputProps={{ min: 1, step: 1 }}
              value={formData.monthsPaid}
              onChange={onChange}
              required
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <DateRangeIcon sx={{ fontSize: 20, color: SSF_ACCENT }} />
                  </InputAdornment>
                ),
              }}
              sx={ssfFieldSx}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              fullWidth
              label="Currency"
              name="currency"
              value={formData.currency || "NPR"}
              onChange={onChange}
              sx={ssfFieldSx}
            >
              {getCurrencyMenuOptions(currencies, formData.currency).map((c) => (
                <MenuItem key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
        <Paper
          elevation={0}
          sx={{
            mt: 2,
            p: 1.5,
            borderRadius: 2,
            bgcolor: alpha(SSF_ACCENT, 0.08),
            border: `1px solid ${alpha(SSF_ACCENT, 0.28)}`,
          }}
        >
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
            Total preview (amount × months)
          </Typography>
          <Typography variant="h6" fontWeight={800} sx={{ color: SSF_ACCENT }}>
            {formatCurrency(previewTotal, formData.currency)}
          </Typography>
        </Paper>
      </Paper>

      <Paper elevation={0} sx={{ ...insetPanelSx, p: { xs: 2, sm: 2.5 } }}>
        <Typography variant="overline" sx={{ color: "text.secondary", fontWeight: 700, letterSpacing: 1.2 }}>
          Dates
        </Typography>
        <Grid container spacing={2} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Date added"
              name="dateAdded"
              type="date"
              value={formData.dateAdded}
              onChange={onChange}
              required
              InputLabelProps={{ shrink: true }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <CalendarMonthIcon sx={{ fontSize: 20, color: SSF_ACCENT }} />
                  </InputAdornment>
                ),
              }}
              sx={ssfFieldSx}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label="Paid date"
              name="paidDate"
              type="date"
              value={formData.paidDate}
              onChange={onChange}
              required
              InputLabelProps={{ shrink: true }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EventAvailableIcon sx={{ fontSize: 20, color: SSF_ACCENT }} />
                  </InputAdornment>
                ),
              }}
              sx={ssfFieldSx}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="Notes (optional)"
              name="notes"
              multiline
              minRows={2}
              value={formData.notes}
              onChange={onChange}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ alignSelf: "flex-start", mt: 1 }}>
                    <NotesIcon sx={{ fontSize: 20, color: SSF_ACCENT }} />
                  </InputAdornment>
                ),
              }}
              sx={{ ...textFieldOutlinedSx, ...ssfFieldSx }}
            />
          </Grid>
        </Grid>
      </Paper>
    </Stack>
  </Box>
);

const SsfInvestmentPage = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const investmentColors = investmentChartColors(theme.palette.mode);
  const queryClient = useQueryClient();
  const { data: currenciesFetched = [] } = useCurrencyQuery();

  const [formData, setFormData] = useState(emptyForm);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const { data: listResponse, isLoading, error } = useSsfCapitalQuery();
  const { data: summaryResponse, isLoading: summaryLoading } = useSsfCapitalSummaryQuery();

  const records = listResponse?.data || [];
  const summary = summaryResponse?.data;

  const totalAmount =
    summary?.totalAmount ?? listResponse?.totalAmount ?? records.reduce((s, r) => s + Number(r.totalAmount || 0), 0);
  const totalMonthsPaid =
    summary?.totalMonthsPaid ??
    listResponse?.totalMonthsPaid ??
    records.reduce((s, r) => s + Number(r.monthsPaid || 0), 0);
  const recordCount = summary?.recordCount ?? listResponse?.count ?? records.length;

  const previewTotal = useMemo(() => {
    const amount = Number(formData.amount) || 0;
    const months = Math.max(1, Number(formData.monthsPaid) || 0);
    return amount * months;
  }, [formData.amount, formData.monthsPaid]);

  const yearlyChartData = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      const year = new Date(r.paidDate).getFullYear();
      if (Number.isNaN(year)) return;
      map[year] = (map[year] || 0) + Number(r.totalAmount || 0);
    });
    return Object.keys(map)
      .sort()
      .map((year) => ({ year: Number(year), total: map[year] }));
  }, [records]);

  const invalidateSsf = () => {
    queryClient.invalidateQueries({ queryKey: ssfCapitalQueryKey });
    queryClient.invalidateQueries({ queryKey: ssfCapitalSummaryQueryKey });
  };

  const addMutation = useMutation({
    mutationFn: createSsf,
    onSuccess: () => {
      invalidateSsf();
      setFormData(emptyForm());
      setOpenAddDialog(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateSsf(id, data),
    onSuccess: () => {
      invalidateSsf();
      setFormData(emptyForm());
      setOpenEditDialog(false);
      setSelectedRecord(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSsf,
    onSuccess: () => {
      invalidateSsf();
      setOpenDeleteDialog(false);
      setSelectedRecord(null);
    },
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const buildPayload = () => {
    const amount = Number(formData.amount);
    const monthsPaid = Math.max(1, parseInt(formData.monthsPaid, 10) || 1);
    if (!formData.dateAdded || !formData.paidDate || amount < 0 || monthsPaid < 1) return null;
    return {
      amount,
      monthsPaid,
      dateAdded: formData.dateAdded,
      paidDate: formData.paidDate,
      currency: formData.currency || "NPR",
      notes: formData.notes?.trim() || "",
    };
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const payload = buildPayload();
    if (payload) addMutation.mutate(payload);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    const payload = buildPayload();
    if (payload && selectedRecord) updateMutation.mutate({ id: selectedRecord._id, data: payload });
  };

  const handleOpenAdd = () => {
    setFormData(emptyForm());
    setOpenAddDialog(true);
  };

  const handleOpenEdit = (record) => {
    setSelectedRecord(record);
    setFormData({
      amount: String(record.amount ?? ""),
      monthsPaid: String(record.monthsPaid ?? 1),
      dateAdded: toDateInput(record.dateAdded),
      paidDate: toDateInput(record.paidDate),
      currency: record.currency || "NPR",
      notes: record.notes || "",
    });
    setOpenEditDialog(true);
  };

  const handleOpenDelete = (record) => {
    setSelectedRecord(record);
    setOpenDeleteDialog(true);
  };

  const formValid =
    formData.dateAdded &&
    formData.paidDate &&
    Number(formData.amount) >= 0 &&
    Number(formData.monthsPaid) >= 1;

  if (isLoading || summaryLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 400 }}>
        <CircularProgress sx={{ color: SSF_ACCENT }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Error loading SSF records: {error.message}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      <InvestmentFormDialog
        open={openAddDialog}
        onClose={() => setOpenAddDialog(false)}
        title="Add SSF contribution"
        subtitle="Social Security Fund — per-month amount and months covered"
        icon={HealthAndSafetyIcon}
        headerVariant="sip"
        formId="ssf-add-form"
        onSubmit={handleAddSubmit}
        submitLabel="Add record"
        isPending={addMutation.isPending}
        submitDisabled={!formValid}
        fullScreen={isMobile}
      >
        <SsfFormFields
          formId="ssf-add-form"
          formData={formData}
          onChange={handleInputChange}
          onSubmit={handleAddSubmit}
          currencies={currenciesFetched}
          previewTotal={previewTotal}
        />
      </InvestmentFormDialog>

      <InvestmentFormDialog
        open={openEditDialog}
        onClose={() => {
          setOpenEditDialog(false);
          setSelectedRecord(null);
        }}
        title="Edit SSF contribution"
        subtitle="Update amounts, dates, or notes"
        icon={HealthAndSafetyIcon}
        headerVariant="sip"
        formId="ssf-edit-form"
        onSubmit={handleEditSubmit}
        submitLabel="Save changes"
        isPending={updateMutation.isPending}
        submitDisabled={!formValid}
        fullScreen={isMobile}
      >
        <SsfFormFields
          formId="ssf-edit-form"
          formData={formData}
          onChange={handleInputChange}
          onSubmit={handleEditSubmit}
          currencies={currenciesFetched}
          previewTotal={previewTotal}
        />
      </InvestmentFormDialog>

      <InvestmentDeleteDialog
        open={openDeleteDialog}
        onClose={() => {
          setOpenDeleteDialog(false);
          setSelectedRecord(null);
        }}
        title="Delete SSF record"
        subtitle="This action cannot be undone"
        message="Remove this Social Security Fund contribution from your history?"
        icon={DeleteIcon}
        headerVariant="stock"
        onConfirm={() => selectedRecord && deleteMutation.mutate(selectedRecord._id)}
        isPending={deleteMutation.isPending}
        fullScreen={isMobile}
        rows={
          selectedRecord
            ? [
                { label: "Paid date", value: formatDate(selectedRecord.paidDate) },
                { label: "Per month", value: formatCurrency(selectedRecord.amount, selectedRecord.currency) },
                { label: "Months", value: selectedRecord.monthsPaid },
                {
                  label: "Total",
                  value: formatCurrency(selectedRecord.totalAmount, selectedRecord.currency),
                  color: SSF_ACCENT,
                },
              ]
            : []
        }
      />

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={{ xs: 1.5, sm: 1.5 }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        sx={{ mb: 3 }}
      >
        <Stack
          direction="row"
          spacing={{ xs: 1.25, sm: 1.5 }}
          sx={{
            flex: 1,
            overflowX: { xs: "auto", sm: "visible" },
            pb: { xs: 0.5, sm: 0 },
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          <InvestmentStatCard
            label="Total SSF invested"
            value={formatCurrency(totalAmount)}
            sub="Sum of totalAmount"
            color={SSF_ACCENT}
            icon={HealthAndSafetyIcon}
          />
          <InvestmentStatCard
            label="Months covered"
            value={totalMonthsPaid}
            sub="Total months paid"
            color={SSF_ACCENT_LIGHT}
            icon={DateRangeIcon}
          />
          <InvestmentStatCard
            label="Records"
            value={recordCount}
            sub={
              summary?.averageAmount
                ? `Avg ${formatCurrency(summary.averageAmount)} / record`
                : "Contribution entries"
            }
            color={colors.primaryDark}
            icon={PaymentsIcon}
          />
        </Stack>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenAdd}
          sx={{
            background: `linear-gradient(135deg, ${SSF_ACCENT} 0%, ${SSF_ACCENT_LIGHT} 100%)`,
            color: "#fff",
            fontWeight: 600,
            borderRadius: "999px",
            px: 3,
            py: 1.5,
            whiteSpace: "nowrap",
            boxShadow: `0 4px 12px ${alpha(SSF_ACCENT, 0.35)}`,
            "&:hover": {
              transform: "translateY(-2px)",
              boxShadow: `0 6px 16px ${alpha(SSF_ACCENT, 0.45)}`,
            },
          }}
        >
          Add SSF
        </Button>
      </Stack>

      {summary?.firstPaidDate && summary?.lastPaidDate && (
        <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 2 }}>
          Paid date range: {formatDate(summary.firstPaidDate)} — {formatDate(summary.lastPaidDate)}
        </Typography>
      )}

      {yearlyChartData.length > 0 && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 2.5 },
            mb: 3,
            borderRadius: 3,
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
          }}
        >
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
            SSF total by paid year (NPR)
          </Typography>
          <Box sx={{ height: { xs: 220, sm: 260 } }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyChartData} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={investmentColors.grid} />
                <XAxis dataKey="year" tick={{ fill: investmentColors.axis, fontSize: 11 }} />
                <YAxis
                  tick={{ fill: investmentColors.axis, fontSize: 10 }}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), "Total"]}
                  contentStyle={{
                    backgroundColor: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 12,
                  }}
                />
                <Bar dataKey="total" fill={SSF_ACCENT} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Paper>
      )}

      <TableContainer
        component={Paper}
        elevation={0}
        sx={{ borderRadius: 3, border: "1px solid", borderColor: "divider", overflowX: "auto" }}
      >
        <Table size={isMobile ? "small" : "medium"}>
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(SSF_ACCENT, 0.06) }}>
              <TableCell sx={{ fontWeight: 700 }}>Paid date</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Added</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                / month
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                Months
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>
                Total
              </TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Notes</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: "text.secondary" }}>
                  No SSF records yet. Add your first contribution above.
                </TableCell>
              </TableRow>
            ) : (
              records.map((row) => (
                <TableRow key={row._id} hover>
                  <TableCell>{formatDate(row.paidDate)}</TableCell>
                  <TableCell>{formatDate(row.dateAdded)}</TableCell>
                  <TableCell align="right">{formatCurrency(row.amount, row.currency)}</TableCell>
                  <TableCell align="right">{row.monthsPaid}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: SSF_ACCENT }}>
                    {formatCurrency(row.totalAmount, row.currency)}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {row.notes || "—"}
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => handleOpenEdit(row)} aria-label="Edit">
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => handleOpenDelete(row)} aria-label="Delete" sx={{ color: colors.error }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default SsfInvestmentPage;
