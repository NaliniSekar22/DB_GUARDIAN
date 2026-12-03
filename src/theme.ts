import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#4f8cff' },
    secondary: { main: '#7c5cff' },
    success: { main: '#2dd4a7' },
    warning: { main: '#f5b83d' },
    error: { main: '#ff6b6b' },
    background: { default: '#0e1117', paper: '#1b2130' },
    divider: '#2a3245',
    text: { primary: '#e6ebf4', secondary: '#8b96ab' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily:
      "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid #2a3245',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: '#2a3245',
        },
      },
    },
  },
});
