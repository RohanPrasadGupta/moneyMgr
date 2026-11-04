"use client";

import React, { useState, useMemo } from "react";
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
  Chip,
  Button,
  IconButton,
  CircularProgress,
  Alert,
  useMediaQuery,
  useTheme,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stack,
  TextField,
  InputAdornment,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import CurrencyBitcoinIcon from "@mui/icons-material/CurrencyBitcoin";
import PaymentsIcon from "@mui/icons-material/Payments";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CurrencyExchangeIcon from "@mui/icons-material/CurrencyExchange";
import { investmentChartColors, colors, gradients } from "../../themeStyles";
import {
  InvestmentFormDialog,
  InvestmentDeleteDialog,
  CoinFormFields,
  InvestmentStatCard,
} from "./InvestmentFormUi";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  normalizeCapitalType,
  signedCoinAmount,
  signedCoinGrandTotal,
} from "../../services/stockCapitalHelpers";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL_COIN_CAPITAL;

const emptyCoinForm = () => ({
  date: "",
  amount: "",
  transactionCharge: "0",
  type: "BUY",
});

const TYPE_FILTERS = [
  { key: "all", label: "All" },
  { key: "BUY", label: "Buy" },
  { key: "SELL", label: "Sell" },
];

const CoinInvestmentPage = () => {
  const theme = useTheme();
  const investmentColors = investmentChartColors(theme.palette.mode);
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState(emptyCoinForm);
  const [typeFilter, setTypeFilter] = useState("all");
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [selectedInvestment, setSelectedInvestment] = useState(null);
  const [bhtToNprRate, setBhtToNprRate] = useState("4.3");

  const bhtToNprOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const value = (4.1 + i * 0.1).toFixed(1);
        return { value, label: `1 BHT = ${value} NPR` };
      }),
    []
  );

  const conversionRate = Number(bhtToNprRate) || 4.3;
  const convertBhtToNpr = (bhtAmount) => bhtAmount * conversionRate;

  // Fetch all coin investments
  const {
    data: apiResponse,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["coinInvestments", typeFilter],
    queryFn: async () => {
      const query = typeFilter !== "all" ? `?type=${typeFilter}` : "";
      const response = await fetch(`${API_BASE_URL}/coin-capital${query}`);
      if (!response.ok) {
        throw new Error("Failed to fetch coin investments");
      }
      return response.json();
    },
  });

  const { data: summaryResponse } = useQuery({
    queryKey: ["coinInvestmentsSummary"],
    queryFn: async () => {
      const response = await fetch(`${API_BASE_URL}/coin-capital/summary/total`);
      if (!response.ok) {
        throw new Error("Failed to fetch coin capital summary");
      }
      return response.json();
    },
  });

  const coinInvestments = apiResponse?.data || [];
  const summary = summaryResponse?.data;
  const listSummary = apiResponse?.summary;

  const invalidateCoin = () => {
    queryClient.invalidateQueries({ queryKey: ["coinInvestments"] });
    queryClient.invalidateQueries({ queryKey: ["coinInvestmentsSummary"] });
  };

  // Add new investment mutation
  const addInvestmentMutation = useMutation({
    mutationFn: async (newInvestment) => {
      const response = await fetch(`${API_BASE_URL}/coin-capital`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(newInvestment),
      });
      if (!response.ok) {
        throw new Error("Failed to add investment");
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateCoin();
      setFormData(emptyCoinForm());
      setOpenAddDialog(false);
    },
  });

  // Update investment mutation
  const updateInvestmentMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await fetch(`${API_BASE_URL}/coin-capital/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error("Failed to update investment");
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateCoin();
      setFormData(emptyCoinForm());
      setOpenEditDialog(false);
      setSelectedInvestment(null);
    },
  });

  // Delete investment mutation
  const deleteInvestmentMutation = useMutation({
    mutationFn: async (id) => {
      const response = await fetch(`${API_BASE_URL}/coin-capital/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to delete investment");
      }
      return response.json();
    },
    onSuccess: () => {
      invalidateCoin();
      setOpenDeleteDialog(false);
      setSelectedInvestment(null);
    },
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleOpenAddDialog = () => {
    setFormData(emptyCoinForm());
    setOpenAddDialog(true);
  };

  const handleOpenEditDialog = (investment) => {
    setSelectedInvestment(investment);
    setFormData({
      date: investment.date.split("T")[0],
      amount: investment.amount.toString(),
      transactionCharge: investment.transactionCharge.toString(),
      type: normalizeCapitalType(investment.type),
    });
    setOpenEditDialog(true);
  };

  const handleOpenDeleteDialog = (investment) => {
    setSelectedInvestment(investment);
    setOpenDeleteDialog(true);
  };

  const buildCoinPayload = () => {
    if (!formData.date || formData.amount === "") return null;
    const amount = parseFloat(formData.amount);
    const transactionCharge = parseFloat(formData.transactionCharge || "0");
    if (Number.isNaN(amount) || amount < 0 || Number.isNaN(transactionCharge) || transactionCharge < 0) return null;
    return {
      date: formData.date,
      amount,
      transactionCharge,
      type: formData.type === "SELL" ? "SELL" : "BUY",
      currency: "THB",
      totalAmount: amount + transactionCharge,
    };
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const payload = buildCoinPayload();
    if (payload) addInvestmentMutation.mutate(payload);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    const payload = buildCoinPayload();
    if (payload && selectedInvestment) {
      updateInvestmentMutation.mutate({
        id: selectedInvestment._id,
        data: payload,
      });
    }
  };

  const handleDeleteConfirm = () => {
    if (selectedInvestment) {
      deleteInvestmentMutation.mutate(selectedInvestment._id);
    }
  };
  const chartData = useMemo(() => {
    if (!coinInvestments.length) return [];
    const yearlyData = {};
    coinInvestments.forEach((investment) => {
      const year = new Date(investment.date).getFullYear();
      if (!yearlyData[year]) {
        yearlyData[year] = { year, buyGrand: 0, sellGrand: 0, netGrand: 0 };
      }
      const total = Number(investment.totalAmount || 0);
      const type = normalizeCapitalType(investment.type);
      if (type === "SELL") yearlyData[year].sellGrand += total;
      else yearlyData[year].buyGrand += total;
      yearlyData[year].netGrand = yearlyData[year].buyGrand - yearlyData[year].sellGrand;
    });
    return Object.keys(yearlyData)
      .sort()
      .map((year) => yearlyData[year]);
  }, [coinInvestments]);

  const formatCurrencyBHT = (amount) => {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency: "THB",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatCurrencyNPR = (amount) => {
    return new Intl.NumberFormat("en-NP", {
      style: "currency",
      currency: "NPR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const row = payload[0]?.payload;
      return (
        <Paper
          sx={{
            p: 2,
            bgcolor: "background.paper",
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
          }}
        >
          <Typography variant="body2" sx={{ color: "text.primary", fontWeight: 600, mb: 1 }}>
            Year: {row?.year}
          </Typography>
          <Typography variant="body2" sx={{ color: "success.main", fontWeight: 600 }}>
            Buy (grand): {formatCurrencyBHT(row?.buyGrand ?? 0)}
          </Typography>
          <Typography variant="body2" sx={{ color: "error.main", fontWeight: 600 }}>
            Sell (grand): {formatCurrencyBHT(row?.sellGrand ?? 0)}
          </Typography>
          <Typography variant="body2" sx={{ color: "primary.main", fontWeight: 700, mt: 0.5 }}>
            Net (BHT): {formatCurrencyBHT(row?.netGrand ?? 0)}
          </Typography>
          <Typography variant="body2" sx={{ color: "success.main", fontWeight: 700, mt: 0.5 }}>
            Net (NPR): {formatCurrencyNPR(convertBhtToNpr(row?.netGrand ?? 0))}
          </Typography>
        </Paper>
      );
    }
    return null;
  };

  const totalInvestment =
    summary?.totalAmount ??
    listSummary?.totalAmount ??
    coinInvestments.reduce((sum, inv) => sum + signedCoinAmount(inv), 0);
  const totalCharges =
    summary?.totalTransactionCharge ??
    listSummary?.totalTransactionCharge ??
    coinInvestments.reduce((sum, inv) => sum + Number(inv.transactionCharge || 0), 0);
  const grandTotal =
    summary?.grandTotal ??
    listSummary?.grandTotal ??
    coinInvestments.reduce((sum, inv) => sum + signedCoinGrandTotal(inv), 0);
  const totalBuyGrand = summary?.totalBuyGrand ?? listSummary?.totalBuyGrand;
  const totalSellGrand = summary?.totalSellGrand ?? listSummary?.totalSellGrand;
  const grandTotalInNPR = convertBhtToNpr(grandTotal);

  const nprSubText = (bhtAmount) => `≈ ${formatCurrencyNPR(convertBhtToNpr(bhtAmount))}`;

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: 400, gap: 2 }}>
        <CircularProgress size={60} sx={{ color: "error.main" }} />
        <Typography variant="h6" sx={{ color: "text.secondary", fontWeight: 600 }}>
          Loading coin investments...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Error loading coin investments: {error.message}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      <InvestmentFormDialog
        open={openAddDialog}
        onClose={() => setOpenAddDialog(false)}
        title="Add Coin Investment"
        subtitle="Record coin capital buy or sell in BHT"
        icon={CurrencyBitcoinIcon}
        headerVariant="coin"
        formId="coin-add-form"
        submitLabel="Add Investment"
        isPending={addInvestmentMutation.isPending}
        submitVariant="success"
      >
        <CoinFormFields
          formId="coin-add-form"
          formData={formData}
          onChange={handleInputChange}
          onSubmit={handleAddSubmit}
          accent="error"
          isMobile={isMobile}
        />
      </InvestmentFormDialog>

      <InvestmentFormDialog
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        title="Edit Coin Investment"
        subtitle="Update type, date, amount, or transaction charge"
        icon={EditIcon}
        headerVariant="coin"
        formId="coin-edit-form"
        submitLabel="Save Changes"
        isPending={updateInvestmentMutation.isPending}
        submitVariant="primary"
      >
        <CoinFormFields
          formId="coin-edit-form"
          formData={formData}
          onChange={handleInputChange}
          onSubmit={handleEditSubmit}
          accent="primary"
          isMobile={isMobile}
        />
      </InvestmentFormDialog>

      <InvestmentDeleteDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        title="Delete Coin Investment"
        subtitle="This action cannot be undone"
        message="Are you sure you want to remove this coin investment record?"
        icon={DeleteIcon}
        headerVariant="coin"
        onConfirm={handleDeleteConfirm}
        isPending={deleteInvestmentMutation.isPending}
        rows={
          selectedInvestment
            ? [
                {
                  label: "Type",
                  value: normalizeCapitalType(selectedInvestment.type),
                  color: normalizeCapitalType(selectedInvestment.type) === "SELL" ? colors.error : colors.success,
                },
                { label: "Date", value: formatDate(selectedInvestment.date) },
                {
                  label: "Amount",
                  value: formatCurrencyBHT(selectedInvestment.amount),
                  color: "primary.main",
                },
                {
                  label: "Total",
                  value: formatCurrencyBHT(selectedInvestment.totalAmount),
                  color: "primary.main",
                },
              ]
            : []
        }
      />

      {/* BHT → NPR conversion */}
      <Paper
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: { xs: 2, sm: 2.5, md: 3 },
          borderRadius: 2,
          border: "1px solid",
          borderColor: alpha(colors.primary, 0.35),
          bgcolor: alpha(colors.primary, 0.04),
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          spacing={2}
        >
          <Box>
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: "text.primary" }}>
              BHT → NPR conversion
            </Typography>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              Select a rate to see NPR amounts on stats, chart tooltips, and the table.
            </Typography>
          </Box>
          <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 200 } }}>
            <InputLabel id="bht-npr-rate-label" sx={{ color: "text.secondary" }}>
              Exchange rate
            </InputLabel>
            <Select
              labelId="bht-npr-rate-label"
              label="Exchange rate"
              value={bhtToNprRate}
              onChange={(e) => setBhtToNprRate(e.target.value)}
              sx={{
                bgcolor: "background.default",
                color: "text.primary",
                borderRadius: 2,
                "& .MuiOutlinedInput-notchedOutline": { borderColor: "divider" },
                "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "primary.main" },
              }}
            >
              {bhtToNprOptions.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {/* Statistics + Add Button */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={{ xs: 1.5, md: 1.5 }}
        alignItems={{ xs: "stretch", md: "center" }}
        justifyContent="space-between"
        sx={{ mb: { xs: 2, sm: 2.5, md: 3 } }}
      >
        <Stack
          direction="row"
          spacing={{ xs: 1.25, sm: 1.5 }}
          sx={{
            flex: 1,
            overflowX: { xs: "auto", md: "visible" },
            pb: { xs: 0.5, md: 0 },
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          <InvestmentStatCard
            label="Net amount (BHT)"
            value={formatCurrencyBHT(totalInvestment)}
            sub="Buy amounts − sell amounts"
            color={colors.errorDark}
            icon={CurrencyBitcoinIcon}
          />
          <InvestmentStatCard
            label="Net grand total (BHT)"
            value={formatCurrencyBHT(grandTotal)}
            sub={
              totalBuyGrand != null && totalSellGrand != null
                ? `Buy ${formatCurrencyBHT(totalBuyGrand)} · Sell ${formatCurrencyBHT(totalSellGrand)}`
                : nprSubText(grandTotal)
            }
            color={colors.primaryDark}
            icon={AccountBalanceWalletIcon}
          />
          <InvestmentStatCard
            label="Transaction charges"
            value={formatCurrencyBHT(totalCharges)}
            sub="Sum of all charges (buy + sell)"
            color={colors.errorDark}
            icon={PaymentsIcon}
          />
          <InvestmentStatCard
            label={`NPR amount (×${conversionRate.toFixed(1)})`}
            value={formatCurrencyNPR(grandTotalInNPR)}
            sub="Grand total converted"
            color={colors.successDark}
            icon={CurrencyExchangeIcon}
          />
        </Stack>
        <Button
          variant="contained"
          startIcon={<AddIcon sx={{ fontSize: { xs: 20, sm: 22, md: 24 } }} />}
          onClick={handleOpenAddDialog}
          fullWidth={isMobile}
          sx={{
            background: gradients.expense,
            color: "#fff",
            fontWeight: 600,
            borderRadius: "999px",
            px: { xs: 2.5, sm: 3, md: 3 },
            py: { xs: 1.25, sm: 1.375, md: 1.5 },
            fontSize: { xs: "0.875rem", sm: "0.9375rem", md: "1rem" },
            whiteSpace: "nowrap",
            boxShadow: `0 4px 12px ${alpha(colors.errorDark, 0.3)}`,
            "&:hover": {
              background: gradients.expenseHover,
              transform: "translateY(-2px)",
              boxShadow: `0 6px 16px ${alpha(colors.errorDark, 0.4)}`,
            },
            transition: "all 0.3s ease",
          }}
        >
          Add Capital
        </Button>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: "wrap", gap: 1 }}>
        {TYPE_FILTERS.map((filter) => {
          const active = typeFilter === filter.key;
          return (
            <Button
              key={filter.key}
              size="small"
              onClick={() => setTypeFilter(filter.key)}
              sx={{
                borderRadius: "999px",
                textTransform: "none",
                fontWeight: 700,
                px: 2,
                bgcolor: active ? alpha(colors.primaryDark, 0.15) : "background.default",
                color: active ? colors.primaryDark : "text.secondary",
                border: "1px solid",
                borderColor: active ? alpha(colors.primaryDark, 0.45) : "divider",
              }}
            >
              {filter.label}
            </Button>
          );
        })}
      </Stack>

      {/* Bar Chart */}
      {coinInvestments.length > 0 ? (
        <Paper
        sx={{
          p: { xs: 2, sm: 3, md: 4 },
          borderRadius: { xs: 2, sm: 2.5, md: 3 },
          bgcolor: "background.paper",
          border: "1px solid", borderColor: "divider",
          mb: { xs: 2, sm: 2.5, md: 3 },
        }}
      >
        <Box sx={{ display: "flex", flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, gap: 2, mb: { xs: 2, sm: 2.5, md: 3 } }}>
          <Box
            sx={{
              background: "linear-gradient(135deg, #ef5350, #e53935)",
              borderRadius: 2,
              p: { xs: 1, sm: 1.25, md: 1.5 },
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CurrencyBitcoinIcon sx={{ fontSize: { xs: 24, sm: 28, md: 32 }, color: "#fff" }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ color: "text.primary", fontSize: { xs: '1.125rem', sm: '1.25rem', md: '1.5rem' } }}>
              Yearly Coin Investment Overview
            </Typography>
            <Typography variant="body2" sx={{ color: "text.secondary", fontSize: { xs: '0.8125rem', sm: '0.875rem' } }}>
              Buy vs sell grand totals per year (amount + charges)
            </Typography>
          </Box>
        </Box>

        <ResponsiveContainer width="100%" height={isMobile ? 300 : isTablet ? 350 : 400}>
          <BarChart data={chartData} margin={{ top: 20, right: isMobile ? 10 : 30, left: isMobile ? 10 : 20, bottom: 5 }}>
            <defs>
              <linearGradient id="coinGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={investmentColors.coinBar.top} stopOpacity={1} />
                <stop offset="100%" stopColor={investmentColors.coinBar.bottom} stopOpacity={0.85} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={investmentColors.grid} />
            <XAxis
              dataKey="year"
              stroke={investmentColors.axis}
              tick={{ fill: investmentColors.axis, fontSize: isMobile ? 12 : 14, fontWeight: 600 }}
            />
            <YAxis
              stroke={investmentColors.axis}
              tick={{ fill: investmentColors.axis, fontSize: isMobile ? 11 : 14 }}
              tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}K`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(100, 181, 246, 0.12)" }} />
            <Legend
              wrapperStyle={{ paddingTop: "20px" }}
              iconType="circle"
              formatter={(value) => (
                <span style={{ color: investmentColors.legend, fontSize: isMobile ? "12px" : "14px", fontWeight: 600 }}>
                  {value}
                </span>
              )}
            />
            <Bar dataKey="buyGrand" fill={colors.successDark} name="Buy (grand)" radius={[8, 8, 0, 0]} />
            <Bar dataKey="sellGrand" fill={colors.errorDark} name="Sell (grand)" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Paper>
      ) : (
        <Paper
          sx={{
            p: { xs: 4, sm: 5, md: 6 },
            borderRadius: { xs: 2, sm: 2.5, md: 3 },
            bgcolor: "background.paper",
            border: "1px solid", borderColor: "divider",
            mb: { xs: 2, sm: 2.5, md: 3 },
            textAlign: "center",
          }}
        >
          <Box
            sx={{
              display: "inline-flex",
              background: "linear-gradient(135deg, #ef5350, #e53935)",
              borderRadius: 3,
              p: { xs: 2, sm: 2.5, md: 3 },
              mb: { xs: 2, sm: 2.5, md: 3 },
            }}
          >
            <CurrencyBitcoinIcon sx={{ fontSize: { xs: 48, sm: 56, md: 64 }, color: "#fff", opacity: 0.7 }} />
          </Box>
          <Typography variant="h5" fontWeight="bold" sx={{ color: "text.primary", mb: 1, fontSize: { xs: '1.25rem', sm: '1.375rem', md: '1.5rem' } }}>
            No Coin Investment Data
          </Typography>
          <Typography variant="body1" sx={{ color: "text.secondary", fontSize: { xs: '0.875rem', sm: '1rem' } }}>
            Start by adding your first coin investment using the button above.
          </Typography>
        </Paper>
      )}

      {/* Transaction List */}
      {coinInvestments.length > 0 && (
        <Paper
          sx={{
            borderRadius: { xs: 2, sm: 2.5, md: 3 },
            bgcolor: "background.paper",
            border: "1px solid", borderColor: "divider",
            overflow: "hidden",
          }}
        >
        <Box
          sx={{
            p: { xs: 2, sm: 2.5, md: 3 },
            borderBottom: "1px solid", borderBottomColor: "divider",
            bgcolor: "background.default",
          }}
        >
          <Typography variant="h5" fontWeight="bold" sx={{ color: "text.primary", fontSize: { xs: '1.125rem', sm: '1.25rem', md: '1.5rem' } }}>
            Transaction History
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5, fontSize: { xs: '0.8125rem', sm: '0.875rem' } }}>
            Detailed list of all coin investments in BHT with transaction charges
          </Typography>
        </Box>

        <TableContainer sx={{ maxHeight: isMobile ? 400 : 500, overflowX: 'auto' }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid", borderBottomColor: "error.main",
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Date
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid",
                    borderBottomColor: "error.main",
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Type
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid", borderBottomColor: "error.main",
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Amount (BHT)
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid", borderBottomColor: "error.main",
                    display: { xs: 'none', sm: 'table-cell' },
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Charges (BHT)
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid", borderBottomColor: "error.main",
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Total (BHT)
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid",
                    borderBottomColor: "success.main",
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Total (NPR)
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid", borderBottomColor: "error.main",
                    display: { xs: 'none', md: 'table-cell' },
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Year
                </TableCell>
                <TableCell
                  align="center"
                  sx={{
                    fontWeight: "bold",
                    fontSize: { xs: "0.75rem", sm: "0.8rem", md: "0.85rem" },
                    bgcolor: "background.paper",
                    color: "text.primary",
                    letterSpacing: 0.5,
                    textTransform: "uppercase",
                    borderBottom: "2px solid", borderBottomColor: "error.main",
                    px: { xs: 1, sm: 2 },
                  }}
                >
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {[...coinInvestments]
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map((transaction) => {
                const rowType = normalizeCapitalType(transaction.type);
                const isSell = rowType === "SELL";
                return (
                <TableRow
                  key={transaction._id}
                  sx={{
                    "&:hover": {
                      bgcolor: isMobile ? "transparent" : "rgba(239, 83, 80, 0.08)",
                    },
                    transition: "all 0.2s ease",
                    "&:nth-of-type(odd)": {
                      bgcolor: "background.paper",
                    },
                    "&:nth-of-type(even)": {
                      bgcolor: "background.default",
                    },
                  }}
                >
                  <TableCell align="center" sx={{ px: { xs: 1, sm: 2 } }}>
                    <Typography variant="body2" sx={{ color: "text.primary", fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      {formatDate(transaction.date)}
                    </Typography>
                  </TableCell>
                  <TableCell align="center" sx={{ px: { xs: 1, sm: 2 } }}>
                    <Chip
                      label={rowType}
                      size="small"
                      sx={{
                        fontWeight: 800,
                        bgcolor: alpha(isSell ? colors.error : colors.success, 0.12),
                        color: isSell ? colors.errorDark : colors.successDark,
                        border: "1px solid",
                        borderColor: alpha(isSell ? colors.error : colors.success, 0.35),
                      }}
                    />
                  </TableCell>
                  <TableCell align="center" sx={{ px: { xs: 1, sm: 2 } }}>
                    <Typography
                      variant="body1"
                      fontWeight="700"
                      sx={{ color: isSell ? "error.main" : "success.main", fontSize: { xs: "0.875rem", sm: "1rem" } }}
                    >
                      {isSell ? "−" : "+"}
                      {formatCurrencyBHT(transaction.amount)}
                    </Typography>
                  </TableCell>
                  <TableCell align="center" sx={{ display: { xs: 'none', sm: 'table-cell' }, px: { xs: 1, sm: 2 } }}>
                    <Chip
                      label={formatCurrencyBHT(transaction.transactionCharge)}
                      size="small"
                      sx={{
                        bgcolor: "rgba(239, 83, 80, 0.15)",
                        color: "error.main",
                        fontWeight: 600,
                        border: "1px solid rgba(239, 83, 80, 0.3)",
                        fontSize: { xs: '0.7rem', sm: '0.8125rem' },
                      }}
                    />
                  </TableCell>
                  <TableCell align="center" sx={{ px: { xs: 1, sm: 2 } }}>
                    <Typography
                      variant="body1"
                      fontWeight="bold"
                      sx={{ color: isSell ? "error.main" : "primary.main", fontSize: { xs: "0.875rem", sm: "1rem" } }}
                    >
                      {isSell ? "−" : "+"}
                      {formatCurrencyBHT(transaction.totalAmount)}
                    </Typography>
                  </TableCell>
                  <TableCell align="center" sx={{ px: { xs: 1, sm: 2 } }}>
                    <Typography variant="body2" fontWeight="700" sx={{ color: "success.main", fontSize: { xs: "0.8rem", sm: "0.875rem" } }}>
                      {formatCurrencyNPR(convertBhtToNpr(isSell ? -transaction.totalAmount : transaction.totalAmount))}
                    </Typography>
                  </TableCell>
                <TableCell align="center" sx={{ display: { xs: 'none', md: 'table-cell' }, px: { xs: 1, sm: 2 } }}>
                  <Typography variant="body2" fontWeight="600" sx={{ color: "#f48fb1", fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    {new Date(transaction.date).getFullYear()}
                  </Typography>
                </TableCell>
                <TableCell align="center" sx={{ px: { xs: 0.5, sm: 2 } }}>
                  <Box sx={{ display: "flex", gap: { xs: 0.5, sm: 1 }, justifyContent: "center" }}>
                    <IconButton
                      size="small"
                      sx={{
                        color: "primary.main",
                        bgcolor: "rgba(144, 202, 249, 0.1)",
                        border: "1px solid rgba(144, 202, 249, 0.3)",
                        "&:hover": {
                          bgcolor: "rgba(144, 202, 249, 0.2)",
                          transform: isMobile ? "none" : "scale(1.1)",
                        },
                        transition: "all 0.2s ease",
                        p: { xs: 0.5, sm: 1 },
                      }}
                      onClick={() => handleOpenEditDialog(transaction)}
                    >
                      <EditIcon sx={{ fontSize: { xs: 16, sm: 18, md: 20 } }} />
                    </IconButton>
                    <IconButton
                      size="small"
                      sx={{
                        color: "error.main",
                        bgcolor: "rgba(239, 83, 80, 0.1)",
                        border: "1px solid rgba(239, 83, 80, 0.3)",
                        "&:hover": {
                          bgcolor: "rgba(239, 83, 80, 0.2)",
                          transform: isMobile ? "none" : "scale(1.1)",
                        },
                        transition: "all 0.2s ease",
                        p: { xs: 0.5, sm: 1 },
                      }}
                      onClick={() => handleOpenDeleteDialog(transaction)}
                    >
                      <DeleteIcon sx={{ fontSize: { xs: 16, sm: 18, md: 20 } }} />
                    </IconButton>
                  </Box>
                </TableCell>
              </TableRow>
            );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      </Paper>
      )}
    </Box>
  );
};

export default CoinInvestmentPage;