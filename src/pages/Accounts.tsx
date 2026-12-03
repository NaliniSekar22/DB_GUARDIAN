import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CableIcon from '@mui/icons-material/Cable';
import DeleteIcon from '@mui/icons-material/Delete';
import { api } from '../api/client';
import type { CloudAccount, ProviderInfo } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/error';

const STATUS_BADGE: Record<string, 'success' | 'error' | 'default'> = {
  success: 'success',
  failed: 'error',
  never: 'default',
};

export default function Accounts() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [accounts, setAccounts] = useState<CloudAccount[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('simulated');
  const [regions, setRegions] = useState('');
  const [creds, setCreds] = useState('');

  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    try {
      const [accRes, provRes] = await Promise.all([
        api.get('/accounts'),
        api.get('/accounts/providers'),
      ]);
      setAccounts(accRes.data.data);
      setProviders(provRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load accounts'));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openDialog = () => {
    setName('');
    setProvider('simulated');
    setRegions('');
    setCreds('');
    setDialogOpen(true);
  };

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    let credentials: Record<string, unknown> = {};
    if (creds.trim()) {
      try {
        credentials = JSON.parse(creds);
      } catch {
        setError('Credentials must be valid JSON');
        return;
      }
    }
    try {
      await api.post('/accounts', {
        name,
        provider,
        regions: regions
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean),
        credentials,
      });
      setDialogOpen(false);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create account'));
    }
  };

  const runScan = async (id: string) => {
    setBusyId(id);
    setError('');
    try {
      await api.post(`/accounts/${id}/scan`);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Scan failed'));
    } finally {
      setBusyId('');
    }
  };

  const testConnection = async (id: string) => {
    setBusyId(id);
    setError('');
    try {
      const res = await api.post(`/accounts/${id}/test-connection`);
      const result = res.data.data;
      setToast(result.ok ? `Connection OK: ${result.message}` : `Connection failed: ${result.message}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Test failed'));
    } finally {
      setBusyId('');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this account? Its discovered instances will remain in the inventory.')) return;
    try {
      await api.delete(`/accounts/${id}`);
      load();
    } catch (err) {
      setError(getErrorMessage(err, 'Delete failed'));
    }
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Cloud Accounts
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Connect cloud providers or databases to discover inventory
          </Typography>
        </Box>
        {isAdmin && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={openDialog}>
            Add account
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Provider</TableCell>
                <TableCell>Regions</TableCell>
                <TableCell>Last scan</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {accounts.map((acc) => (
                <TableRow key={acc.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {acc.name}
                    </Typography>
                    {acc.lastScanError && (
                      <Typography variant="caption" color="error.main">
                        {acc.lastScanError}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip label={acc.provider} size="small" color="primary" variant="outlined" />
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>
                    {acc.regions?.length ? acc.regions.join(', ') : 'default'}
                  </TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>
                    {acc.lastScanAt ? new Date(acc.lastScanAt).toLocaleString() : 'never'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={acc.lastScanStatus}
                      size="small"
                      color={STATUS_BADGE[acc.lastScanStatus] ?? 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<PlayArrowIcon />}
                        disabled={busyId === acc.id}
                        onClick={() => runScan(acc.id)}
                      >
                        Scan
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<CableIcon />}
                        disabled={busyId === acc.id}
                        onClick={() => testConnection(acc.id)}
                      >
                        Test
                      </Button>
                      {isAdmin && (
                        <Button
                          size="small"
                          color="error"
                          startIcon={<DeleteIcon />}
                          onClick={() => remove(acc.id)}
                        >
                          Delete
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {accounts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                    No accounts yet. Add one to start discovering databases.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={create}>
          <DialogTitle>Add cloud account</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              <TextField
                label="Account name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                fullWidth
                inputProps={{ minLength: 2 }}
              />
              <FormControl fullWidth>
                <InputLabel>Provider</InputLabel>
                <Select
                  label="Provider"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                >
                  {providers.map((p) => (
                    <MenuItem key={p.name} value={p.name}>
                      {p.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Regions (comma-separated, optional)"
                placeholder="us-east-1, us-west-2"
                value={regions}
                onChange={(e) => setRegions(e.target.value)}
                fullWidth
              />
              <TextField
                label="Credentials (JSON, optional)"
                placeholder='{"connectionStrings": ["mongodb://localhost:27017"]}'
                value={creds}
                onChange={(e) => setCreds(e.target.value)}
                fullWidth
                multiline
                rows={3}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Create account
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={() => setToast('')}
        message={toast}
      />
    </Stack>
  );
}
