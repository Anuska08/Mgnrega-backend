const mongoose = require('mongoose');

// This schema is based on the 'records' from your API response
const MgnregaDataSchema = new mongoose.Schema({
  fin_year: { type: String, index: true },
  month: { type: String, index: true },
  state_code: String,
  state_name: { type: String, index: true },
  district_code: String,
  district_name: { type: String, index: true },
  Approved_Labour_Budget: Number,
  Average_Wage_rate_per_day_per_person: Number,
  Average_days_of_employment_provided_per_Household: Number,
  Differently_abled_persons_worked: Number,
  Material_and_skilled_Wages: Number,
  Number_of_Completed_Works: Number,
  Number_of_GPs_with_NIL_exp: Number,
  Number_of_Ongoing_Works: Number,
  Persondays_of_Central_Liability_so_far: Number,
  SC_persondays: Number,
  SC_workers_against_active_workers: Number,
  ST_persondays: Number,
  ST_workers_against_active_workers: Number,
  Total_Adm_Expenditure: Number,
  Total_Exp: Number,
  Total_Households_Worked: Number,
  Total_Individuals_Worked: Number,
  Total_No_of_Active_Job_Cards: Number,
  Total_No_of_Active_Workers: Number,
  Total_No_of_HHs_completed_100_Days_of_Wage_Employment: Number,
  Total_No_of_JobCards_issued: Number,
  Total_No_of_Workers: Number,
  Total_No_of_Works_Takenup: Number,
  Wages: Number,
  Women_Persondays: Number,
  percent_of_Category_B_Works: Number,
  percent_of_Expenditure_on_Agriculture_Allied_Works: Number,
  percent_of_NRM_Expenditure: Number,
  percentage_payments_gererated_within_15_days: Number,
  Remarks: String,
  // Timestamp for when this record was last updated in our DB
  last_updated: { type: Date, default: Date.now }
}, {
  // Automatically manage createdAt and updatedAt timestamps
  timestamps: true
});

// Create a compound index to quickly find unique records
MgnregaDataSchema.index({ fin_year: 1, month: 1, district_name: 1 }, { unique: true });

module.exports = mongoose.model('MgnregaData', MgnregaDataSchema);
