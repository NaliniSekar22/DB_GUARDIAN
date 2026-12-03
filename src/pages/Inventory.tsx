import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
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
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { api } from '../api/client';
import type { DbInstance, Paginated } from '../api/types';
import { getErrorMessage } from '../utils/error';
import { moneyPrecise, scoreColor } from '../utils/format';

const PROVIDERS = ['aws', 'azure', 'gcp', 'mongodb', 'simulated'];

export default function Inventory() {
  const [data, setData] = useState<Paginated<DbInstance> | null>(null);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [provider, setProvider] = useState('');
  const [usage, setUsage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/inventory', {
        params: {
          page: page + 1,
          limit: 25,
          search: search || undefined,
          provider: provider || undefined,
          isUnused: usage === 'unused' ? 'true' : usage === 'active' ? 'false' : undefined,
          sort: '-costPerMonth',
        },
      });
      setData(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load inventory'));
    } finally {
      setLoading(false);
    }
  }, [page, search, provider, usage]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Database Inventory
        </Typography>
        <Typography variant="body2" color="text.secondary">
          All discovered databases across connected cloud accounts
        </Typography>
      </Box>

      <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
        <TextField
          label="Search"
          size="small"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          sx={{ minWidth: 200 }}
        />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Provider</InputLabel>
          <Select
            label="Provider"
            value={provider}
            onChange={(e) => {
              setProvider(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">All providers</MenuItem>
            {PROVIDERS.map((p) => (
              <MenuItem key={p} value={p}>
                {p}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Usage</InputLabel>
          <Select
            label="Usage"
            value={usage}
            onChange={(e) => {
              setUsage(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="unused">Unused only</MenuItem>
            <MenuItem value="active">Active only</MenuItem>
          </Select>
        </FormControl>
        <Box sx={{ flexGrow: 1 }} />
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchData}
          disabled={loading}
        >
          Refresh
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Provider</TableCell>
                <TableCell>Engine</TableCell>
                <TableCell>Region</TableCell>
                <TableCell>Class</TableCell>
                <TableCell align="right">Cost / mo</TableCell>
                <TableCell>Idle score</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && data === null && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                      <CircularProgress />
                    </Box>
                  </TableCell>
                </TableRow>
              )}
              {(data?.items ?? []).map((inst) => (
                <TableRow key={inst.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {inst.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      {inst.endpoint ?? inst.instanceClass}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={inst.provider} size="small" color="primary" variant="outlined" />
                  </TableCell>
                  <TableCell sx={{ textTransform: 'capitalize' }}>{inst.engine}</TableCell>
                  <TableCell sx={{ color: 'text.secondary' }}>{inst.region}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: 13 }}>
                    {inst.instanceClass}
                  </TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                    {moneyPrecise(inst.costPerMonth)}
                  </TableCell>
                  <TableCell sx={{ minWidth: 140 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="caption" sx={{ width: 26, fontFamily: 'monospace' }}>
                        {inst.unusedScore}
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={inst.unusedScore}
                        sx={{
                          flex: 1,
                          height: 6,
                          borderRadius: 3,
                          bgcolor: 'background.default',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: scoreColor(inst.unusedScore),
                          },
                        }}
                      />
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={inst.isUnused ? 'Unused' : 'Active'}
                      size="small"
                      color={inst.isUnused ? 'error' : 'success'}
                      variant="outlined"
                    />
                  </TableCell>
                </TableRow>
              ))}
              {(data?.items ?? []).length === 0 && !loading && (
                <TableRow>
                  <TableCell colSpan={8} sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                    No databases found. Add an account and run a scan.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
        {data && (
          <TablePagination
            component="div"
            count={data.total}
            page={page}
            onPageChange={(_e, newPage) => setPage(newPage)}
            rowsPerPage={25}
            rowsPerPageOptions={[25]}
          />
        )}
      </Card>
    </Stack>
  );
}
