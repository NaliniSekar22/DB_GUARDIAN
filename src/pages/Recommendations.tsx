import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  FormControl,
  InputLabel,
  LinearProgress,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { api } from '../api/client';
import type { Recommendation } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/error';
import { money } from '../utils/format';

type ChipColor = 'default' | 'primary' | 'success' | 'error' | 'warning';

const TYPE_BADGE: Record<string, ChipColor> = {
  DELETE: 'error',
  RIGHTSIZE: 'warning',
  PAUSE: 'warning',
  KEEP: 'success',
};

const STATUS_BADGE: Record<string, ChipColor> = {
  PENDING: 'warning',
  APPROVED: 'primary',
  APPLIED: 'success',
  REJECTED: 'default',
};

export default function Recommendations() {
  const { user } = useAuth();
  const [items, setItems] = useState<Recommendation[]>([]);
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [error, setError] = useState('');

  const canDecide = user?.role === 'admin' || user?.role === 'analyst';

  const fetchData = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/recommendations', {
        params: { status: status || undefined, type: type || undefined, limit: 100 },
      });
      setItems(res.data.data.items);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load recommendations'));
    }
  }, [status, type]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const decide = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      await api.patch(`/recommendations/${id}/status`, { status: decision });
      fetchData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update recommendation'));
    }
  };

  const totalSavings = items
    .filter((r) => r.status === 'PENDING')
    .reduce((sum, r) => sum + r.estimatedMonthlySavings, 0);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Recommendations
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Actionable cost-optimization suggestions — {money(totalSavings)}/mo in pending savings
        </Typography>
      </Box>

      <Stack direction="row" spacing={2} flexWrap="wrap">
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Status</InputLabel>
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <MenuItem value="">All statuses</MenuItem>
            {['PENDING', 'APPROVED', 'APPLIED', 'REJECTED'].map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Type</InputLabel>
          <Select label="Type" value={type} onChange={(e) => setType(e.target.value)}>
            <MenuItem value="">All types</MenuItem>
            {['DELETE', 'RIGHTSIZE', 'PAUSE', 'KEEP'].map((t) => (
              <MenuItem key={t} value={t}>
                {t}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Database</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Reason</TableCell>
                <TableCell align="right">Savings / mo</TableCell>
                <TableCell>Confidence</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((rec) => (
                <TableRow key={rec.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {rec.instanceId?.name ?? 'Unknown'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                      {rec.instanceId?.engine} · {rec.instanceId?.provider}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={rec.type}
                      size="small"
                      color={TYPE_BADGE[rec.type] ?? 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={rec.status}
                      size="small"
                      color={STATUS_BADGE[rec.status] ?? 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell sx={{ maxWidth: 320 }}>{rec.reason}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                    {money(rec.estimatedMonthlySavings)}
                  </TableCell>
                  <TableCell sx={{ minWidth: 120 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption" sx={{ width: 34, fontFamily: 'monospace' }}>
                        {rec.confidence}%
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={rec.confidence}
                        sx={{
                          flex: 1,
                          height: 6,
                          borderRadius: 3,
                          bgcolor: 'background.default',
                          '& .MuiLinearProgress-bar': {
                            bgcolor:
                              rec.confidence >= 75
                                ? 'error.main'
                                : rec.confidence >= 60
                                  ? 'warning.main'
                                  : 'success.main',
                          },
                        }}
                      />
                    </Stack>
                  </TableCell>
                  <TableCell align="right">
                    {rec.status === 'PENDING' && canDecide && (
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => decide(rec.id, 'APPROVED')}
                        >
                          Approve
                        </Button>
                        <Button size="small" variant="outlined" onClick={() => decide(rec.id, 'REJECTED')}>
                          Reject
                        </Button>
                      </Stack>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                    No recommendations yet. Run a scan to generate them.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
      </Card>
    </Stack>
  );
}
