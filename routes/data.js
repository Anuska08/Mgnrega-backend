const express = require('express');
const router = express.Router();
const MgnregaData = require('../models/MgnregaData');

// Helper to format numbers with commas
const formatNumber = (num) => {
    if (typeof num !== 'number') return num;
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * GET /api/data/dashboard
 * Fetches all necessary data for the dashboard for a specific district and period.
 */
router.get('/dashboard', async (req, res) => {
    const { district, period } = req.query; // 'period' isn't used yet, but could be
    
    if (!district) {
        return res.status(400).json({ message: 'District query parameter is required.' });
    }

    try {
        // 1. Find the latest data for the selected district
        const latestData = await MgnregaData.findOne({
            district_name: district.toUpperCase() // Match district name (case-insensitive)
        }).sort({ fin_year: -1, month: -1 }); // Get the most recent entry

        if (!latestData) {
            return res.status(404).json({ message: 'No data found for this district.' });
        }
        
        // 2. Format the KPI data as the frontend expects
        const kpiData = {
            households: formatNumber(latestData.Total_Households_Worked),
            workDays: formatNumber(latestData.Total_Individuals_Worked), // Using Individuals Worked as "Work Days"
            funds: `₹ ${(latestData.Total_Exp / 100).toFixed(2)} Cr`, // Assuming Total_Exp is in Lakhs, converting to Crores
            completed: formatNumber(latestData.Number_of_Completed_Works),
            averageWage: `₹ ${latestData.Average_Wage_rate_per_day_per_person.toFixed(0)}`,
            completionRate: latestData.percent_of_Category_B_Works, // Assuming this is the completion rate
            change: "+0.0", // You would need historical data to calculate this
        };

        // 3. Get Top 10 districts by total expenditure for the same period
        const topDistricts = await MgnregaData.find({
            fin_year: latestData.fin_year,
            month: latestData.month
        })
        .sort({ Total_Exp: -1 })
        .limit(10);

        const comparisonData = topDistricts.map(d => ({
            name: d.district_name.charAt(0) + d.district_name.slice(1).toLowerCase(),
            "Expenditure (Cr)": (d.Total_Exp / 100).toFixed(2), // Assuming Lakhs, converting to Crores
        }));

        // 4. Get monthly trend for the selected district for the current financial year
        const trendData = await MgnregaData.find({
            district_name: district.toUpperCase(),
            fin_year: latestData.fin_year
        }).sort({ month: 1 }); // Sort by month

        const monthOrder = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
        
        const monthlyData = trendData.map(d => ({
            name: d.month,
            "Work Days (in Lakhs)": (d.Total_Individuals_Worked / 100000).toFixed(2)
        })).sort((a, b) => monthOrder.indexOf(a.name) - monthOrder.indexOf(b.name)); // Sort by calendar month

        // 5. Get fund utilization breakdown
        const fundData = [
            { name: 'Wages Paid', value: latestData.Wages },
            { name: 'Material Costs', value: latestData.Material_and_skilled_Wages },
            { name: 'Admin Costs', value: latestData.Total_Adm_Expenditure },
        ];
        
        // Send all data in one response
        res.json({
            kpiData,
            comparisonData,
            monthlyData,
            fundData
        });

    } catch (error) {
        console.error('Error in /api/data/dashboard:', error);
        res.status(500).json({ message: 'Server error while fetching dashboard data.' });
    }
});

module.exports = router;
