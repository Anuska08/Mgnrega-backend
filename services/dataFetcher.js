const axios = require('axios');
const MgnregaData = require('../models/MgnregaData');

// --- START: Hardcoded values from your prompt ---
// API Key you provided
const API_KEY = process.env.DATA_GOV_API_KEY;
// Resource URL constructed from the 'index_name' in your metadata
const API_URL = process.env.DATA_GOV_RESOURCE_URL;
// --- END: Hardcoded values ---

const fetchAndCacheData = async () => {
  console.log('🔄 Starting data fetch from data.gov.in...');

  let allRecords = [];
  let offset = 0;
  const limit = 1000; // Fetch in batches of 1000
  let totalRecords = 0;
  let hasMore = true;

  try {
    do {
      const options = {
        params: {
          'api-key': API_KEY,
          'format': 'json',
          'filters[state_name]': 'ODISHA',
          'limit': limit,
          'offset': offset
        },
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      };

      console.log(`Fetching from URL: ${API_URL} with ODISHA filter... (Offset: ${offset})`);
      const response = await axios.get(API_URL, options);

      const records = response.data?.records;
      
      // On the first request, set the total number of records to fetch
      if (offset === 0) {
        totalRecords = response.data?.total || 0;
        console.log(`ℹ️ API reports a total of ${totalRecords} records for ODISHA.`);
        if (totalRecords === 0) {
          console.log('⚠️ API reported 0 total records. Aborting.');
          hasMore = false;
        }
      }

      // If records are found, add them to the list
      if (records && records.length > 0) {
        allRecords.push(...records);
        offset += records.length;
        console.log(`✅ Fetched ${records.length} records. Total so far: ${allRecords.length}`);
        
        // Stop if we've fetched all records or if the API returned fewer than the limit
        if (allRecords.length >= totalRecords || records.length < limit) {
          hasMore = false;
        }
      } else {
        console.log('ℹ️ No more records found at this offset. Ending fetch loop.');
        hasMore = false;
      }

    } while (hasMore);

    if (allRecords.length === 0) {
      console.log('⚠️ No records found in total from API. (Check API key, resource ID, and filters)');
      return;
    }

    console.log(`✅ Found ${allRecords.length} total records from API. Caching to database...`);

    // Use bulk operations for efficiency
    // This logic is the same as your original file
    const bulkOps = allRecords.map(record => {
      // Convert numeric fields from string to number
      const numericRecord = {};
      for (const key in record) {
        const schemaPath = MgnregaData.schema.path(key);
        if (schemaPath && schemaPath.instance === 'Number') {
          // Parse float, default to 0 if parsing fails (e.g., "NA" or empty string)
          numericRecord[key] = parseFloat(record[key]) || 0;
        } else {
          numericRecord[key] = record[key];
        }
      }

      return {
        updateOne: {
          // Find record by unique combination
          filter: { 
            fin_year: record.fin_year, 
            month: record.month, 
            district_name: record.district_name 
          },
          // Update with new data, or insert if it doesn't exist
          update: { $set: { ...numericRecord, last_updated: new Date() } },
          upsert: true // This is the key: update or insert
        }
      };
    });

    const result = await MgnregaData.bulkWrite(bulkOps);

    console.log('✅ Data fetch and cache complete!');
    console.log(`   - New records added: ${result.upsertedCount}`);
    console.log(`   - Existing records updated: ${result.modifiedCount}`);

  } catch (error) {
    if (error.response) {
        console.error('❌ Error fetching data. API responded with status:', error.response.status);
        console.error('Error details:', error.response.data);
    } else if (error.request) {
        console.error('❌ Error fetching data. No response received:', error.request);
    } else {
        console.error('❌ Error in data fetcher setup:', error.message);
    }
  }
};

module.exports = { fetchAndCacheData };