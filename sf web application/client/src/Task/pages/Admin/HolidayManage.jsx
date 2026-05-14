import React, { useEffect, useState } from "react";
import axios from "axios";
import { SlCalender } from "react-icons/sl";
import * as XLSX from "xlsx";
import AddHolidayModal from "./AddHolidayModal";

const statusColors = {
  pending: "bg-yellow-200 text-yellow-800",
  active: "bg-green-200 text-green-800",
  inactive: "bg-red-200 text-red-800",
};

const HolidayManage = () => {
  const [leaveData, setLeaveData] = useState([]);
  const [openModal, setOpenModal] = useState(false);

  const year = new Date().getFullYear();

  useEffect(() => {
    fetchLeaveData();
  }, []);

  const fetchLeaveData = async () => {
    try {
      const { data } = await axios.get(
        "https://sf.doaguru.com/api/getAllHolidaysCurrentYear"
      );
      setLeaveData(data);
    } catch (error) {
      console.error("Failed to fetch leave data", error);
    }
  };

  const updateLeaveStatus = async (id, status) => {
    try {
      const confirm = window.confirm(
        `Do you want to update status to ${status}`
      );
      if (confirm) {
        const res = await axios.put(
          `https://sf.doaguru.com/api/updateHolidayStatus/${id}`,
          { status }
        );
        fetchLeaveData();
        alert(`Leave Status Updated to ${status}`);
      }
    } catch (error) {
      console.log(error);
      alert(error.response.data.message);
    }
  };

  const deleteHolidays = async (id) => {
    try {
      const confirm = window.confirm(`Do you want to Delete Holiday`);
      if (confirm) {
        const res = await axios.delete(
          `https://sf.doaguru.com/api/deleteHoliday/${id}`
        );
        fetchLeaveData();
        alert(`Holiday deleted successfully`);
      }
    } catch (error) {
      console.log(error);
      alert(error.response.data.message);
    }
  };

  const downloadExcel = () => {
    if (leaveData.length === 0) {
      alert("No data to export");
      return;
    }

    const worksheetData = leaveData.map((item, index) => ({
      "S. No": index + 1,
      "User ID": item.id,
      Name: item.full_name,
      "Leave Date": item.leave_date,
      Duration: item.leave_duration,
      Type: item.leave_type,
      Reason: item.leave_reason,
      Status: item.leave_status,
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Leave Report");

    XLSX.writeFile(workbook, "Admin_Leave_Report.xlsx");
  };

  return (
    <>
      <div className="p-6 bg-white shadow rounded-lg overflow-x-auto">
        <h2 className="text-xl font-bold mb-4 text-center">
          All Holidays List of {year}
        </h2>
        <div className="flex justify-end mb-4">
          <button
            className="bg-sky-500 p-2 px-2 rounded hover:bg-sky-700 text-white font-bold flex items-center gap-2"
            onClick={() => setOpenModal(true)}
          >
            <SlCalender /> Add Holiday Manually
          </button>
        </div>
        <div className="max-h-[400px] overflow-y-auto border rounded-md">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-100 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-2 text-left bg-gray-100">#</th>
                <th className="px-4 py-2 text-left bg-gray-100">
                  Holiday Date
                </th>
                <th className="px-4 py-2 text-left bg-gray-100">
                  Holiday Title
                </th>
                <th className="px-4 py-2 text-left bg-gray-100">
                  Holiday Status
                </th>
                <th className="px-4 py-2 text-left bg-gray-100">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leaveData.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-4">
                    No Holiday data found.
                  </td>
                </tr>
              ) : (
                leaveData.map((leave, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-2">{index + 1}</td>
                    <td className="px-4 py-2">{leave?.holiday_date}</td>
                    <td className="px-4 py-2">{leave?.holiday_title}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          statusColors[leave.holiday_status]
                        }`}
                      >
                        {leave.holiday_status}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex justify-start space-x-2">
                        <button
                          disabled={leave.holiday_status === "active"}
                          className={`p-2 px-2 rounded bg-green-400 text-black font-semibold hover:bg-green-600`}
                          onClick={() => updateLeaveStatus(leave.hid, "active")}
                        >
                          Active
                        </button>
                        <button
                          disabled={leave.holiday_status === "inactive"}
                          className="p-2 px-2 rounded bg-red-400 text-black font-semibold hover:bg-red-600"
                          onClick={() =>
                            updateLeaveStatus(leave.hid, "inactive")
                          }
                        >
                          Inactive
                        </button>

                        <button
                          className="p-2 px-2 rounded bg-yellow-400 text-black font-semibold hover:bg-red-600"
                          onClick={() => deleteHolidays(leave.hid)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <div className="flex justify-end mb-4 mt-2">
        <button
          onClick={downloadExcel}
          className="bg-green-500 text-white font-bold px-4 py-2 rounded hover:bg-green-600"
        >
          Download Leave Report
        </button>
      </div>
      <AddHolidayModal
        isOpen={openModal}
        onClose={() => setOpenModal()}
        fetchLeaveData={fetchLeaveData}
      />
    </>
  );
};

export default HolidayManage;
