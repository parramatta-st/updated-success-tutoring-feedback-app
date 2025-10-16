
import '../styles.css';
import { DataProvider } from '../lib/data-context';

export default function App({ Component, pageProps }) {
  return (
    <DataProvider>
      <Component {...pageProps} />
    </DataProvider>
  );
}
