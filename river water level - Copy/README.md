# Smart River Water-Level Monitoring System

A modern, responsive web dashboard and mobile UI for monitoring river water levels using IoT sensors. Built for authorities and field operators to monitor water levels, device health, and receive real-time alerts.

## Features

### 🗂 Pages and Components

- **Login/Authentication Page** - Secure user authentication with role-based access
- **Dashboard/Home Page** - Real-time overview with summary cards and interactive charts
- **Site/Device Detail Page** - Detailed sensor information with historical data
- **Alerts & Notifications** - Alert management with filtering and acknowledgment
- **Risk Heat-Map** - Interactive map with risk zones and forecasting
- **Device Management** - Sensor configuration and settings
- **Analytics & Data Export** - Comprehensive data analysis and export tools
- **User Profile Management** - User settings and notification preferences

### 🎨 Design Features

- **Responsive Design** - Works seamlessly on desktop, tablet, and mobile devices
- **Color-coded Status** - Green (safe), Yellow (warning), Red (danger) indicators
- **Interactive Charts** - Real-time data visualization with Chart.js
- **Interactive Maps** - Leaflet-based maps with custom markers and overlays
- **Modern UI** - Clean, intuitive interface with smooth animations

### 📊 Data Visualization

- Water level trends with threshold indicators
- Forecast charts with confidence intervals
- Battery status monitoring
- Device health metrics
- Connectivity status overview
- Alert severity distribution

### 🔔 Alert System

- Real-time alert notifications
- Severity-based categorization (Info, Warning, Danger)
- Alert acknowledgment and dismissal
- SMS/Email notification support (configurable)

## Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Charts**: Chart.js
- **Maps**: Leaflet
- **Data**: Mock API with real-time simulation
- **Styling**: CSS Custom Properties, Responsive Grid/Flexbox
- **Icons**: Font Awesome

## Demo Credentials

The system includes three demo user roles:

| Role | Username | Password | Permissions |
|------|----------|----------|-------------|
| Administrator | admin@rivermonitor.com | admin123 | Full access to all features |
| Field Operator | operator@rivermonitor.com | operator123 | Dashboard, Sites, Alerts, Devices |
| Data Viewer | viewer@rivermonitor.com | viewer123 | Dashboard, Sites, Analytics |

## Installation and Setup

1. **Clone or download** the project files to your local machine

2. **Install dependencies** (optional, for live server):
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm start
   # OR use any local server like Python's built-in server:
   python -m http.server 3000
   # OR use Live Server extension in VS Code
   ```

4. **Open in browser**:
   Navigate to `http://localhost:3000`

## File Structure

```
river-water-level/
├── index.html              # Main application file
├── package.json            # NPM dependencies and scripts
├── README.md               # This file
├── css/
│   └── styles.css          # Main stylesheet with responsive design
├── js/
│   ├── app.js              # Main application logic and routing
│   ├── auth.js             # Authentication and user management
│   ├── dashboard.js        # Dashboard functionality
│   ├── charts.js           # Chart creation and management
│   ├── maps.js             # Map functionality and markers
│   └── data.js             # Mock data and API simulation
```

## Key Features Detail

### Real-time Data Simulation
- Automatic water level updates every 30 seconds
- Battery level degradation simulation
- Random alert generation
- Status changes based on threshold breaches

### Responsive Design
- Mobile-first approach
- Breakpoints: 480px, 768px, 1024px
- Touch-friendly interface on mobile devices
- Collapsible navigation for smaller screens

### Data Management
- Mock API with realistic data patterns
- Historical data generation (30 data points)
- Forecast data with confidence intervals
- Real-time updates with WebSocket simulation

### Charts and Visualizations
- Line charts for water level trends
- Forecast charts with confidence bands
- Doughnut charts for status distribution
- Bar charts for battery levels
- Custom gauge for water level percentage

### Map Integration
- Interactive Leaflet maps
- Custom markers with status-based colors
- Popup information windows
- Layer switching (Street, Satellite, Terrain)
- Risk zone overlays for heat-map

## Customization

### Adding New Sites
Edit the `MOCK_DATA.sites` array in `js/data.js` to add new monitoring locations.

### Modifying Thresholds
Update the `warningThreshold` and `dangerThreshold` values for each site.

### Styling Changes
Modify CSS custom properties in `styles.css` to change the color scheme:

```css
:root {
    --color-safe: #4CAF50;      /* Green for safe status */
    --color-warning: #FF9800;   /* Yellow for warning */
    --color-danger: #F44336;    /* Red for danger */
    --color-primary: #2196F3;   /* Primary blue */
}
```

## Future Enhancements

- **Backend Integration**: Replace mock API with real backend services
- **WebSocket Support**: True real-time data streaming
- **Push Notifications**: Browser push notifications for alerts
- **Data Export**: PDF report generation and CSV exports
- **Advanced Analytics**: ML-based predictions and anomaly detection
- **Multi-language Support**: Internationalization (i18n)
- **Offline Support**: Service Worker for offline functionality

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test on multiple devices and browsers
5. Submit a pull request

## License

This project is open source and available under the [MIT License](LICENSE).

---

**Smart River Monitoring System** - Built for monitoring water levels and ensuring community safety through real-time IoT sensor data.