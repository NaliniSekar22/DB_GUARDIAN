import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { api } from '../api/client';
import type { CostSnapshot, DashboardSummary } from '../api/types';
import { getErrorMessage } from '../utils/error';

const money = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

const TOOLTIP_STYLE = {
  background: '#161b26',
  border: '1px solid #2a3245',
  borderRadius: 8,
};

function StatCard({ title, value, sub, valueColor }: {
  title: string;
  value: string;
  sub: string;
  valueColor?: string;
}) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {title}
        </Typography>
        <Typography variant="h4" fontWeight={700} sx={{ mt: 1, color: valueColor }}>
          {value}
        </Typography>
        <Typography variant="caption" color="success.main">
          {sub}
        </Typography>
      </CardContent>
    </Card>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {title}
        </Typography>
        <Box sx={{ height: 260 }}>{children}</Box>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [snapshots, setSnapshots] = useState<CostSnapshot[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/costs/summary'),
      api.get('/costs/snapshots', { params: { limit: 30 } }),
    ])
      .then(([summaryRes, snapRes]) => {
        setSummary(summaryRes.data.data);
        setSnapshots(snapRes.data.data);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load dashboard')));
  }, []);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!summary) {
    return (
      <Box sx={{ height: '60vh', display: 'grid', placeItems: 'center' }}>
        <Typography color="text.secondary">Loading dashboard…</Typography>
      </Box>
    );
  }

  const latest = summary.latestSnapshot;
  const trendData = snapshots.map((s) => ({
    date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    cost: s.totalCostPerMonth,
    savings: s.potentialSavingsPerMonth,
  }));

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Dashboard
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Overview of database spend and optimization opportunities
        </Typography>
      </Box>

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Monthly spend"
            value={money(summary.totalCostPerMonth)}
            sub={`across ${summary.totalInstances} databases`}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Unused databases"
            value={String(summary.unusedInstances)}
            sub={
              summary.totalInstances
                ? `${Math.round((summary.unusedInstances / summary.totalInstances) * 100)}% of inventory`
                : 'no inventory yet'
            }
            valueColor="error.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Potential savings"
            value={money(summary.potentialSavingsPerMonth)}
            sub="per month from recommendations"
            valueColor="success.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            title="Unused score threshold"
            value="60"
            sub="databases scoring above are flagged"
          />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid item xs={12} lg={6}>
          <ChartCard title="Cost trend">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="costFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f8cff" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#4f8cff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3245" />
                <XAxis dataKey="date" stroke="#8b96ab" fontSize={12} />
                <YAxis stroke="#8b96ab" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <RechartsTooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v: number) => [money(v), 'Monthly cost']}
                />
                <Area
                  type="monotone"
                  dataKey="cost"
                  stroke="#4f8cff"
                  fill="url(#costFill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </Grid>

        <Grid item xs={12} lg={6}>
          <ChartCard title="Spend by provider">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={latest?.byProvider ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a3245" />
                <XAxis dataKey="provider" stroke="#8b96ab" fontSize={12} />
                <YAxis stroke="#8b96ab" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <RechartsTooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v: number) => [money(v), 'Cost']}
                />
                <Bar dataKey="cost" fill="#2dd4a7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </Grid>

        <Grid item xs={12} lg={6}>
          <ChartCard title="Unused vs. active">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Active', value: summary.totalInstances - summary.unusedInstances },
                    { name: 'Unused', value: summary.unusedInstances },
                  ]}
                  dataKey="value"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                >
                  <Cell fill="#2dd4a7" />
                  <Cell fill="#ff6b6b" />
                </Pie>
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
            <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 1 }}>
              <Chip label="Active" size="small" color="success" variant="outlined" />
              <Chip label="Unused" size="small" color="error" variant="outlined" />
            </Stack>
          </ChartCard>
        </Grid>

        <Grid item xs={12} lg={6}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Spend by engine
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Engine</TableCell>
                    <TableCell>Databases</TableCell>
                    <TableCell align="right">Monthly cost</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(latest?.byEngine ?? []).map((e) => (
                    <TableRow key={e.engine}>
                      <TableCell sx={{ textTransform: 'capitalize' }}>{e.engine}</TableCell>
                      <TableCell>{e.count}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                        {money(e.cost)}
                      </TableCell>
                    </TableRow>
                  ))}
                  {(latest?.byEngine ?? []).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} sx={{ color: 'text.secondary' }}>
                        No data yet — run a scan from the Accounts page
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
