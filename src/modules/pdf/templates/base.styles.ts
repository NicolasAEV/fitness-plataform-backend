export const baseStyles = `
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
    min-height: 100vh;
    color: #f8fafc;
    padding: 24px;
  }
  
  .container {
    max-width: 800px;
    margin: 0 auto;
  }
  
  .card {
    padding: 24px;
    margin-bottom: 20px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  }
  
  .header {
    text-align: center;
    margin-bottom: 32px;
    padding-bottom: 20px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  }
  
  .logo {
    font-size: 28px;
    font-weight: 700;
    background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 8px;
  }
  
  .subtitle {
    color: #94a3b8;
    font-size: 14px;
  }
  
  h1 {
    font-size: 24px;
    font-weight: 600;
    color: #f8fafc;
    margin-bottom: 8px;
  }
  
  h2 {
    font-size: 18px;
    font-weight: 600;
    color: #f8fafc;
    margin-bottom: 16px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  h2::before {
    content: '';
    display: inline-block;
    width: 4px;
    height: 20px;
    background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
    border-radius: 2px;
  }
  
  .description {
    color: #94a3b8;
    font-size: 14px;
    line-height: 1.6;
    margin-bottom: 16px;
  }
  
  .client-info {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    margin-bottom: 24px;
  }
  
  .info-item {
    background: rgba(15, 23, 42, 0.5);
    padding: 12px 16px;
    border-radius: 12px;
    border: 1px solid rgba(148, 163, 184, 0.1);
  }
  
  .info-label {
    font-size: 12px;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  
  .info-value {
    font-size: 16px;
    color: #f8fafc;
    font-weight: 500;
  }
  
  .badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 9999px;
    font-size: 12px;
    font-weight: 500;
    margin-right: 8px;
    margin-bottom: 8px;
  }
  
  .badge-orange {
    background: rgba(249, 115, 22, 0.2);
    color: #fb923c;
    border: 1px solid rgba(249, 115, 22, 0.3);
  }
  
  .badge-purple {
    background: rgba(168, 85, 247, 0.2);
    color: #c084fc;
    border: 1px solid rgba(168, 85, 247, 0.3);
  }
  
  .badge-green {
    background: rgba(34, 197, 94, 0.2);
    color: #4ade80;
    border: 1px solid rgba(34, 197, 94, 0.3);
  }
  
  .badge-blue {
    background: rgba(59, 130, 246, 0.2);
    color: #60a5fa;
    border: 1px solid rgba(59, 130, 246, 0.3);
  }
  
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 16px;
  }
  
  th {
    background: rgba(15, 23, 42, 0.8);
    padding: 12px 16px;
    text-align: left;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #94a3b8;
    border-bottom: 1px solid rgba(148, 163, 184, 0.2);
  }
  
  td {
    padding: 12px 16px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.1);
    font-size: 14px;
    color: #e2e8f0;
  }
  
  tr:last-child td {
    border-bottom: none;
  }
  
  .exercise-row {
    background: rgba(15, 23, 42, 0.3);
  }
  
  .exercise-row:nth-child(even) {
    background: rgba(15, 23, 42, 0.5);
  }
  
  .meal-card {
    background: rgba(15, 23, 42, 0.5);
    border: 1px solid rgba(148, 163, 184, 0.1);
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 16px;
  }
  
  .meal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    padding-bottom: 12px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  }
  
  .meal-name {
    font-size: 16px;
    font-weight: 600;
    color: #f8fafc;
  }
  
  .meal-time {
    color: #f97316;
    font-size: 14px;
    font-weight: 500;
  }
  
  .macros-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    margin-bottom: 24px;
  }
  
  .macro-card {
    background: rgba(15, 23, 42, 0.5);
    border: 1px solid rgba(148, 163, 184, 0.1);
    border-radius: 12px;
    padding: 16px;
    text-align: center;
  }
  
  .macro-value {
    font-size: 24px;
    font-weight: 700;
    margin-bottom: 4px;
  }
  
  .macro-label {
    font-size: 12px;
    color: #94a3b8;
    text-transform: uppercase;
  }
  
  .calories { color: #f97316; }
  .protein { color: #22c55e; }
  .carbs { color: #3b82f6; }
  .fats { color: #a855f7; }
  
  .footer {
    text-align: center;
    margin-top: 32px;
    padding-top: 20px;
    border-top: 1px solid rgba(148, 163, 184, 0.2);
    color: #64748b;
    font-size: 12px;
  }
  
  .date-info {
    display: flex;
    gap: 24px;
    margin-top: 16px;
  }
  
  .date-item {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #94a3b8;
    font-size: 13px;
  }
  
  .notes {
    background: rgba(249, 115, 22, 0.1);
    border: 1px solid rgba(249, 115, 22, 0.2);
    border-radius: 8px;
    padding: 12px 16px;
    color: #fbbf24;
    font-size: 13px;
    font-style: italic;
  }
`;
