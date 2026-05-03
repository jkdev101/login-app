import { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { format, subDays } from 'date-fns';
import AIChatbot from './AIChatbot';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('participantOI');
  
  // Data State for Participant OI
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [targetDate, setTargetDate] = useState(new Date());
  const [actualDataDate, setActualDataDate] = useState(null);

  // Data State for FII/DII Cash
  const [fiiDiiData, setFiiDiiData] = useState([]);
  const [fiiDiiLoading, setFiiDiiLoading] = useState(false);
  const [fiiDiiError, setFiiDiiError] = useState(null);

  const fetchDataForDate = async (date) => {
    const dateStr = format(date, 'ddMMyyyy');
    const url = `/nse/content/nsccl/fao_participant_oi_${dateStr}.csv`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const text = await response.text();
      
      if (text.includes('<html') || text.includes('<!DOCTYPE')) {
        throw new Error('Received HTML instead of CSV');
      }

      let lines = text.split('\n');
      if (lines[0].toLowerCase().includes('participant wise open interest')) {
        lines.shift();
      }
      const cleanedCsv = lines.join('\n');

      return new Promise((resolve, reject) => {
        Papa.parse(cleanedCsv, {
          header: true,
          skipEmptyLines: true,
          transformHeader: (header) => header.trim(),
          complete: (results) => {
            if (results.data && results.data.length > 0) {
              resolve(results.data);
            } else {
              reject(new Error('No data found in CSV'));
            }
          },
          error: (error) => {
            reject(error);
          }
        });
      });
    } catch (e) {
      throw e;
    }
  };

  const loadData = async (startDate) => {
    setLoading(true);
    setError(null);
    setData([]);
    setActualDataDate(null);

    let currentDate = startDate;
    let found = false;
    let attempts = 0;
    const maxAttempts = 15;

    while (!found && attempts < maxAttempts) {
      try {
        const result = await fetchDataForDate(currentDate);
        const validData = result.filter(row => row['Client Type']);
        if (validData.length > 0) {
          setData(validData);
          setActualDataDate(currentDate);
          found = true;
        } else {
           throw new Error("Parsed data empty");
        }
      } catch (err) {
        currentDate = subDays(currentDate, 1);
        attempts++;
      }
    }

    if (!found) {
      setError('Could not fetch data for the past 15 days. Please try again later.');
    }
    setLoading(false);
  };

  const fetchFiiDiiData = async () => {
    setFiiDiiLoading(true);
    setFiiDiiError(null);
    try {
      const response = await fetch('/api/fii-dii');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const jsonData = await response.json();
      setFiiDiiData(jsonData);
    } catch (err) {
      setFiiDiiError('Could not fetch FII/DII data. Please try again later.');
    } finally {
      setFiiDiiLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'participantOI' && data.length === 0 && !error) {
      loadData(targetDate);
    } else if (activeTab === 'fiiDiiCash' && fiiDiiData.length === 0 && !fiiDiiError) {
      fetchFiiDiiData();
    }
  }, [activeTab]); // Load data when switching to this tab if not already loaded

  const handleDateChange = (e) => {
    const newDate = new Date(e.target.value);
    if (!isNaN(newDate)) {
      setTargetDate(newDate);
      loadData(newDate);
    }
  };

  const formatNumber = (numStr) => {
    if (!numStr) return '0';
    const num = parseInt(numStr.replace(/,/g, ''), 10);
    return isNaN(num) ? '0' : num.toLocaleString('en-IN');
  };

  const renderCard = (participantData) => {
    if (!participantData) return null;
    return (
      <div className="card" key={participantData['Client Type']}>
        <h2>{participantData['Client Type']}</h2>
        <div className="data-row">
          <span className="data-label">Future Index</span>
          <div>
            <span className="data-value long" title="Long">L: {formatNumber(participantData['Future Index Long'])}</span>
            {' | '}
            <span className="data-value short" title="Short">S: {formatNumber(participantData['Future Index Short'])}</span>
          </div>
        </div>
        <div className="data-row">
          <span className="data-label">Future Stock</span>
          <div>
            <span className="data-value long" title="Long">L: {formatNumber(participantData['Future Stock Long'])}</span>
            {' | '}
            <span className="data-value short" title="Short">S: {formatNumber(participantData['Future Stock Short'])}</span>
          </div>
        </div>
        <div className="data-row">
          <span className="data-label">Option Index Call</span>
          <div>
             <span className="data-value long" title="Long">L: {formatNumber(participantData['Option Index Call Long'])}</span>
             {' | '}
             <span className="data-value short" title="Short">S: {formatNumber(participantData['Option Index Call Short'])}</span>
          </div>
        </div>
        <div className="data-row">
          <span className="data-label">Option Index Put</span>
          <div>
             <span className="data-value long" title="Long">L: {formatNumber(participantData['Option Index Put Long'])}</span>
             {' | '}
             <span className="data-value short" title="Short">S: {formatNumber(participantData['Option Index Put Short'])}</span>
          </div>
        </div>
        <div className="data-row">
          <span className="data-label">Option Stock Call</span>
          <div>
             <span className="data-value long" title="Long">L: {formatNumber(participantData['Option Stock Call Long'])}</span>
             {' | '}
             <span className="data-value short" title="Short">S: {formatNumber(participantData['Option Stock Call Short'])}</span>
          </div>
        </div>
        <div className="data-row">
          <span className="data-label">Option Stock Put</span>
          <div>
             <span className="data-value long" title="Long">L: {formatNumber(participantData['Option Stock Put Long'])}</span>
             {' | '}
             <span className="data-value short" title="Short">S: {formatNumber(participantData['Option Stock Put Short'])}</span>
          </div>
        </div>
        <div className="data-row" style={{marginTop: '1rem', borderTop: '2px solid #eee', paddingTop: '1rem'}}>
          <span className="data-label" style={{fontWeight: 'bold'}}>Total Contracts</span>
          <div>
             <span className="data-value long" style={{fontWeight: 'bold'}} title="Total Long">L: {formatNumber(participantData['Total Long Contracts'])}</span>
             {' | '}
             <span className="data-value short" style={{fontWeight: 'bold'}} title="Total Short">S: {formatNumber(participantData['Total Short Contracts'])}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderDashboard = () => (
    <div className="dashboard">
      <div className="header">
        <h1>NSE Participant-wise Open Interest</h1>
        {actualDataDate && !loading && (
          <p>Showing data for: <strong>{format(actualDataDate, 'dd MMM yyyy')}</strong></p>
        )}
      </div>
      <div className="date-selector">
        <label htmlFor="date-picker">Select Date: </label>
        <input 
          type="date" 
          id="date-picker" 
          value={format(targetDate, 'yyyy-MM-dd')} 
          onChange={handleDateChange} 
          max={format(new Date(), 'yyyy-MM-dd')}
        />
        <p style={{fontSize: '0.8rem', color: '#666', marginTop: '0.5rem'}}>
          (If data is unavailable for the selected date, it fetches the most recent available date backwards)
        </p>
      </div>
      {loading && <div className="loading">Fetching data from NSE...</div>}
      {error && !loading && <div className="error">{error}</div>}
      {!loading && !error && data.length > 0 && (
        <div className="grid">
          {data.map(participantData => renderCard(participantData))}
        </div>
      )}
    </div>
  );

  const renderFiiDiiDashboard = () => (
    <div className="dashboard">
      <div className="header">
        <h1>FII/DII Cash Market Activity</h1>
        {fiiDiiData.length > 0 && !fiiDiiLoading && (
          <p>Showing data for: <strong>{fiiDiiData[0].date}</strong> (Provisional)</p>
        )}
      </div>

      {fiiDiiLoading && <div className="loading">Fetching FII/DII data...</div>}
      {fiiDiiError && !fiiDiiLoading && <div className="error">{fiiDiiError}</div>}
      
      {!fiiDiiLoading && !fiiDiiError && fiiDiiData.length > 0 && (
        <div className="grid">
          {fiiDiiData.map(item => (
            <div className="card" key={item.category}>
              <h2>{item.category}</h2>
              <div className="data-row">
                <span className="data-label">Buy Value</span>
                <span className="data-value long">₹ {item.buyValue} Cr</span>
              </div>
              <div className="data-row">
                <span className="data-label">Sell Value</span>
                <span className="data-value short">₹ {item.sellValue} Cr</span>
              </div>
              <div className="data-row" style={{marginTop: '1rem', borderTop: '2px solid #eee', paddingTop: '1rem'}}>
                <span className="data-label" style={{fontWeight: 'bold'}}>Net Value</span>
                <span className={`data-value ${parseFloat(item.netValue) >= 0 ? 'long' : 'short'}`} style={{fontWeight: 'bold'}}>
                  ₹ {item.netValue} Cr
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderContent = () => {
    switch(activeTab) {
      case 'participantOI':
        return renderDashboard();
      case 'fiiDiiCash':
        return renderFiiDiiDashboard();
      case 'optionChain':
        return <div className="placeholder-view">Option Chain Data (Coming Soon)</div>;
      case 'marketBreadth':
        return <div className="placeholder-view">Market Breadth (Coming Soon)</div>;
      case 'aiAnalysis':
        return <AIChatbot contextData={{ participantOI: data, fiiDiiCash: fiiDiiData }} />;
      case 'settings':
        return <div className="placeholder-view">Settings</div>;
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2>NSE Data Analysis</h2>
        <ul className="sidebar-menu">
          <li 
            className={activeTab === 'participantOI' ? 'active' : ''} 
            onClick={() => setActiveTab('participantOI')}
          >
            Participant OI
          </li>
          <li 
            className={activeTab === 'fiiDiiCash' ? 'active' : ''} 
            onClick={() => setActiveTab('fiiDiiCash')}
          >
            FII/DII Cash
          </li>
          <li 
            className={activeTab === 'optionChain' ? 'active' : ''} 
            onClick={() => setActiveTab('optionChain')}
          >
            Option Chain
          </li>
          <li 
            className={activeTab === 'marketBreadth' ? 'active' : ''} 
            onClick={() => setActiveTab('marketBreadth')}
          >
            Market Breadth
          </li>
          <li 
            className={activeTab === 'aiAnalysis' ? 'active' : ''} 
            onClick={() => setActiveTab('aiAnalysis')}
          >
            AI Analysis
          </li>
          <li 
            className={activeTab === 'settings' ? 'active' : ''} 
            onClick={() => setActiveTab('settings')}
          >
            Settings
          </li>
        </ul>
      </aside>
      
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
