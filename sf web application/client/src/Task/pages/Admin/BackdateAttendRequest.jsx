import axios from "axios";
import React, { useEffect, useState } from "react";

const BackdateAttendRequest = () => {
  let user = localStorage.getItem("user");
  user = JSON.parse(user);
  console.log(user);

  const [requestData, setRequestData] = useState([]);

  const getAllBackDateReq = async () => {
    try {
      const { data } = await axios.get(
        `https://sf.doaguru.com/api/getAllBackDateRequest`
      );
      setRequestData(data);
    } catch (error) {
      console.log(error);
    }
  };

  console.log(requestData);

  const deleteBackDateRequest = async (id) => {
    try {
      const confirm = window.confirm("Delete back dated request ?");
      if (confirm) {
        const res = await axios.delete(
          `https://sf.doaguru.com/api/deleteBackDateRequest/${id}`
        );
        alert("request deleted successfully");
        getAllBackDateReq();
      }
    } catch (error) {
      console.log(error);
      alert(error.response.data.message);
    }
  };

  const updateBackDateRequest = async (id, status) => {
    try {
      const confirm = window.confirm(`Do you want to ${status}`);
      if (confirm) {
        const res = await axios.put(
          `https://sf.doaguru.com/api/updateBackDateRequestStatus/${id}`,
          { status, reviewBy: user?.id }
        );
        alert(`request ${status} successfully`);
        getAllBackDateReq();
      }
    } catch (error) {
      console.log(error);
      alert(error.response.data.message);
    }
  };

  useEffect(() => {
    getAllBackDateReq();
  }, []);

  return (
    <>
      <div className="min-w-full min-h-auto bg-gray-50">
        <h2 className="text-2xl font-bold text-center py-6">
          Back Date Attendance Request
        </h2>

        <div className="overflow-x-auto mx-4">
          <table className="w-full table-auto border-collapse border border-gray-300 text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border px-4 py-2 whitespace-nowrap">User ID</th>
                <th className="border px-4 py-2 whitespace-nowrap">
                  User Name
                </th>
                <th className="border px-4 py-2 whitespace-nowrap">
                  Request Date
                </th>
                <th className="border px-4 py-2 whitespace-nowrap">Reason</th>
                <th className="border px-4 py-2 whitespace-nowrap">Status</th>
                <th className="border px-4 py-2 whitespace-nowrap">
                  Requested Date & Time
                </th>
                <th className="border px-4 py-2 whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody>
              {Array.isArray(requestData) && requestData.length > 0 ? (
                requestData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="border px-4 py-2">{row.employee_id}</td>
                    <td className="border px-4 py-2">{row.full_name}</td>
                    <td className="border px-4 py-2">{row.request_date}</td>
                    <td className="border px-4 py-2">{row.abr_reason}</td>
                    <td className="border px-4 py-2">
                      <span
                        className={`px-2 py-1 rounded-full text-white font-semibold text-xs ${
                          row.abr_status === "approved"
                            ? "bg-green-500"
                            : row.abr_status === "rejected"
                            ? "bg-red-500"
                            : "bg-yellow-500"
                        }`}
                      >
                        {row.abr_status}
                      </span>
                    </td>
                    <td className="border px-4 py-2">{row.requested_at}</td>
                    <td className="border px-4 py-2">
                      <div className="flex justify-start space-x-4">
                        <button
                          className={`${
                            row.abr_status === "approved"
                              ? "bg-gray-500"
                              : "bg-green-500 hover:bg-green-600"
                          } p-2 px-4 rounded text-white font-bold`}
                          onClick={() =>
                            updateBackDateRequest(row?.request_id, "approved")
                          }
                        >
                          Approve
                        </button>
                        <button
                          className={`${
                            row.abr_status === "approved"
                              ? "bg-gray-500"
                              : "bg-yellow-500 hover:bg-yellow-600"
                          } p-2 px-4 rounded text-white font-bold`}
                          onClick={() =>
                            updateBackDateRequest(row?.request_id, "rejected")
                          }
                        >
                          Reject
                        </button>
                        <button
                          disabled={row.abr_status === "approved"}
                          className={`${
                            row.abr_status === "approved"
                              ? "bg-gray-500"
                              : "bg-red-500 hover:bg-red-600"
                          } p-2 px-4 rounded text-white font-bold`}
                          onClick={() => deleteBackDateRequest(row?.request_id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="13" className="text-center py-4 text-red-500">
                    No attendance records available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default BackdateAttendRequest;
