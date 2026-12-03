import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { api } from '../api/client';
import type { AppAlert } from '../api/types';
import { getErrorMessage } from '../utils/error';

const SEVERITY_BADGE: Record<string, 'info' | 'warning' | 'error'> = {
  INFO: 'info',
  WARNING: 'warning',
  CRITICAL: 'error',
};

export default function Alerts() {
  const [alerts, setAlerts] = useState<AppAlert[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/alerts', { params: { limit: 100 } });
      setAlerts(res.data.data.items);
      setUnread(res.data.data.unread);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load alerts'));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    await api.patch(`/alerts/${id}/read`);
    load();
  };

  const markAll = async () => {
    await api.post('/alerts/read-all');
    load();
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Alerts
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {unread} unread alerts
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<DoneAllIcon />}
          onClick={markAll}
          disabled={unread === 0}
        >
          Mark all read
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Severity</TableCell>
                <TableCell>Message</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>When</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {alerts.map((alert) => (
                <TableRow key={alert.id} hover sx={{ opacity: alert.isRead ? 0.55 : 1 }}>
                  <TableCell>
                    <Chip
                      label={alert.severity}
                      size="small"
                      color={SEVERITY_BADGE[alert.severity] ?? 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{alert.message}</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontFamily: 'monospace', fontSize: 12 }}>
                    {alert.type}
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>
                    {new Date(alert.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell align="right">
                    {!alert.isRead && (
                      <Button size="small" variant="outlined" onClick={() => markRead(alert.id)}>
                        Mark read
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {alerts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                    No alerts.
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
