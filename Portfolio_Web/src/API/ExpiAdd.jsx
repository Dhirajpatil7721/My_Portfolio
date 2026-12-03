import React, { useState, useMemo } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FaBuilding, 
  FaGlobe,
  FaUserTie, 
  FaCalendarAlt, 
  FaClock, 
  FaFileAlt, 
  FaTimes,
  FaSave,
  FaBriefcase,
  FaExclamationCircle
} from "react-icons/fa";
import {
  MONTH_OPTIONS,
  getYearOptions,
  formatMonthYear,
  calculateDuration,
} from "../utils/experienceUtils";

const ExpiAdd = ({ isOpen, onClose, onAddExperience }) => {
    const currentYear = String(new Date().getFullYear());
    const currentMonth = String(new Date().getMonth() + 1).padStart(2, "0");
    const yearOptions = useMemo(() => getYearOptions(2000), []);

    const [formState, setFormState] = useState({
        company: "",
        companyWebsite: "",
        position: "",
        startMonth: currentMonth,
        startYear: currentYear,
        endMonth: currentMonth,
        endYear: currentYear,
        isPresent: false,
        description: "",
    });
    const [errorMsg, setErrorMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

    const startDate = formatMonthYear(formState.startMonth, formState.startYear);
    const endDate = formState.isPresent
        ? "Present"
        : formatMonthYear(formState.endMonth, formState.endYear);
    const durationInfo = calculateDuration(startDate, endDate);
    const calculatedExp = durationInfo?.isValidOrder ? durationInfo.formatted : "";

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setErrorMsg("");
        setFormState((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const resetForm = () => {
        setFormState({
            company: "",
            companyWebsite: "",
            position: "",
            startMonth: currentMonth,
            startYear: currentYear,
            endMonth: currentMonth,
            endYear: currentYear,
            isPresent: false,
            description: "",
        });
        setErrorMsg("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formState.company.trim() || !formState.position.trim() || !formState.description.trim()) {
            setErrorMsg("Please fill in Company Name, Position, and Description.");
            return;
        }
        if (!durationInfo || !durationInfo.isValidOrder) {
            setErrorMsg("End Date cannot be earlier than Start Date.");
            return;
        }

        const payload = {
            company: formState.company.trim(),
            companyWebsite: formState.companyWebsite.trim(),
            position: formState.position.trim(),
            startDate,
            endDate,
            exp: calculatedExp,
            description: formState.description.trim(),
        };

        setIsSubmitting(true);
        try {
            const response = await axios.post(`${API_BASE_URL}/experience`, payload);
            onAddExperience(response.data?.data || response.data);
            onClose();
            resetForm();
        } catch (err) {
            console.error("Error adding experience:", err);
            setErrorMsg(err.response?.data?.message || "Failed to save experience. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    // Animation variants
    const overlayVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: 0.3 } },
        exit: { opacity: 0, transition: { duration: 0.2 } }
    };

    const modalVariants = {
        hidden: { opacity: 0, scale: 0.8, y: 20 },
        visible: { 
            opacity: 1, 
            scale: 1, 
            y: 0,
            transition: { 
                type: "spring",
                stiffness: 300,
                damping: 25,
                duration: 0.4
            }
        },
        exit: { 
            opacity: 0, 
            scale: 0.8, 
            y: 20,
            transition: { duration: 0.2 }
        }
    };

    const formItemVariants = {
        hidden: { opacity: 0, x: -20 },
        visible: { 
            opacity: 1, 
            x: 0,
            transition: { 
                type: "spring",
                stiffness: 100,
                damping: 12
            }
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    variants={overlayVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-black/60 backdrop-blur-sm p-4"
                    onClick={onClose}
                >
                    <motion.div
                        variants={modalVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="relative w-full max-w-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal content */}
                        <div className="relative transform overflow-hidden rounded-2xl bg-white shadow-2xl">
                            {/* Modal header with gradient and pattern */}
                            <div className="relative bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-6 py-5 overflow-hidden">
                                {/* Decorative pattern */}
                                <div className="absolute inset-0 opacity-10">
                                    <svg className="absolute left-0 top-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                                        <path d="M0,0 L100,100 M100,0 L0,100" stroke="white" strokeWidth="2" />
                                    </svg>
                                </div>
                                
                                <div className="flex items-center justify-between relative z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                                            <FaBriefcase className="text-white text-xl" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-white">Add New Experience</h3>
                                            <p className="text-white/80 text-xs mt-0.5">Fill in the details below</p>
                                        </div>
                                    </div>
                                    <motion.button
                                        whileHover={{ rotate: 90, scale: 1.1 }}
                                        whileTap={{ scale: 0.9 }}
                                        onClick={onClose}
                                        className="rounded-lg p-1.5 text-white/80 hover:text-white hover:bg-white/20 transition-all duration-200"
                                    >
                                        <FaTimes className="w-5 h-5" />
                                    </motion.button>
                                </div>
                            </div>

                            {/* Modal body */}
                            <div className="bg-white px-5 sm:px-6 py-5 max-h-[65vh] overflow-y-auto">
                                <form id="add-experience-form" onSubmit={handleSubmit} className="space-y-4">
                                    {/* Company Name */}
                                    <motion.div variants={formItemVariants} initial="hidden" animate="visible">
                                        <label htmlFor="company" className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            <span className="flex items-center gap-2">
                                                <FaBuilding className="text-blue-600" />
                                                Company Name
                                            </span>
                                        </label>
                                        <input
                                            id="company"
                                            type="text"
                                            name="company"
                                            value={formState.company}
                                            onChange={handleChange}
                                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all text-sm"
                                            placeholder="e.g. Google"
                                            required
                                        />
                                    </motion.div>

                                    {/* Company Website (Optional) */}
                                    <motion.div variants={formItemVariants} initial="hidden" animate="visible">
                                        <label htmlFor="companyWebsite" className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            <span className="flex items-center gap-2">
                                                <FaGlobe className="text-cyan-600" />
                                                Company Website
                                                <span className="text-xs font-normal text-gray-400">(Optional)</span>
                                            </span>
                                        </label>
                                        <input
                                            id="companyWebsite"
                                            type="text"
                                            name="companyWebsite"
                                            value={formState.companyWebsite}
                                            onChange={handleChange}
                                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-200 outline-none transition-all text-sm"
                                            placeholder="e.g. https://company.com"
                                        />
                                    </motion.div>

                                    {/* Position */}
                                    <motion.div variants={formItemVariants} initial="hidden" animate="visible">
                                        <label htmlFor="position" className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            <span className="flex items-center gap-2">
                                                <FaUserTie className="text-indigo-600" />
                                                Position
                                            </span>
                                        </label>
                                        <input
                                            id="position"
                                            type="text"
                                            name="position"
                                            value={formState.position}
                                            onChange={handleChange}
                                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-sm"
                                            placeholder="e.g. Software Engineer"
                                            required
                                        />
                                    </motion.div>

                                    {/* Start Date (Month & Year) */}
                                    <motion.div variants={formItemVariants} initial="hidden" animate="visible">
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            <span className="flex items-center gap-2">
                                                <FaCalendarAlt className="text-green-600" />
                                                Start Date
                                            </span>
                                        </label>
                                        <div className="grid grid-cols-2 gap-3">
                                            <select
                                                aria-label="Start Month"
                                                name="startMonth"
                                                value={formState.startMonth}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition-all text-sm bg-white"
                                            >
                                                {MONTH_OPTIONS.map((m) => (
                                                    <option key={m.value} value={m.value}>
                                                        {m.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                aria-label="Start Year"
                                                name="startYear"
                                                value={formState.startYear}
                                                onChange={handleChange}
                                                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition-all text-sm bg-white"
                                            >
                                                {yearOptions.map((year) => (
                                                    <option key={year} value={year}>
                                                        {year}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </motion.div>

                                    {/* End Date (Month & Year or Present) */}
                                    <motion.div variants={formItemVariants} initial="hidden" animate="visible">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label className="block text-sm font-semibold text-gray-700">
                                                <span className="flex items-center gap-2">
                                                    <FaCalendarAlt className="text-orange-600" />
                                                    End Date
                                                </span>
                                            </label>
                                            <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    name="isPresent"
                                                    checked={formState.isPresent}
                                                    onChange={handleChange}
                                                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                Currently working here (Present)
                                            </label>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <select
                                                aria-label="End Month"
                                                name="endMonth"
                                                value={formState.endMonth}
                                                onChange={handleChange}
                                                disabled={formState.isPresent}
                                                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-sm bg-white disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                                            >
                                                {MONTH_OPTIONS.map((m) => (
                                                    <option key={m.value} value={m.value}>
                                                        {m.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <select
                                                aria-label="End Year"
                                                name="endYear"
                                                value={formState.endYear}
                                                onChange={handleChange}
                                                disabled={formState.isPresent}
                                                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all text-sm bg-white disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                                            >
                                                {yearOptions.map((year) => (
                                                    <option key={year} value={year}>
                                                        {year}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </motion.div>

                                    {/* Auto-calculated Duration */}
                                    <motion.div variants={formItemVariants} initial="hidden" animate="visible">
                                        <label htmlFor="exp" className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            <span className="flex items-center justify-between">
                                                <span className="flex items-center gap-2">
                                                    <FaClock className="text-purple-600" />
                                                    Duration
                                                </span>
                                                <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                                                    Auto-calculated
                                                </span>
                                            </span>
                                        </label>
                                        <input
                                            id="exp"
                                            type="text"
                                            name="exp"
                                            value={calculatedExp || "Invalid date range"}
                                            readOnly
                                            className={`w-full px-4 py-2.5 rounded-lg border text-sm font-medium outline-none ${
                                                durationInfo?.isValidOrder
                                                    ? "border-purple-200 bg-purple-50/60 text-purple-800"
                                                    : "border-red-300 bg-red-50 text-red-600"
                                            }`}
                                        />
                                    </motion.div>

                                    {/* Description */}
                                    <motion.div variants={formItemVariants} initial="hidden" animate="visible">
                                        <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-1.5">
                                            <span className="flex items-center gap-2">
                                                <FaFileAlt className="text-pink-600" />
                                                Description
                                            </span>
                                        </label>
                                        <textarea
                                            id="description"
                                            name="description"
                                            rows={4}
                                            value={formState.description}
                                            onChange={handleChange}
                                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 outline-none transition-all text-sm resize-none"
                                            placeholder="Describe your responsibilities and achievements"
                                            required
                                        />
                                    </motion.div>

                                    {errorMsg && (
                                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 flex items-center gap-2">
                                            <FaExclamationCircle className="flex-shrink-0" />
                                            <span>{errorMsg}</span>
                                        </div>
                                    )}
                                </form>
                            </div>

                            {/* Modal footer */}
                            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                                <div className="flex flex-col sm:flex-row-reverse gap-3">
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        type="submit"
                                        form="add-experience-form"
                                        disabled={isSubmitting || !durationInfo?.isValidOrder}
                                        className={`flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2.5 rounded-lg text-sm font-semibold text-white shadow-lg transition-all duration-200 ${
                                            isSubmitting || !durationInfo?.isValidOrder
                                                ? 'bg-gradient-to-r from-blue-400 to-indigo-400 cursor-not-allowed' 
                                                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl'
                                        }`}
                                    >
                                        {isSubmitting ? (
                                            <>
                                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                <span>Adding...</span>
                                            </>
                                        ) : (
                                            <>
                                                <FaSave />
                                                <span>Save Experience</span>
                                            </>
                                        )}
                                    </motion.button>
                                    
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        type="button"
                                        onClick={onClose}
                                        className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2.5 rounded-lg text-sm font-semibold text-gray-700 bg-white border border-gray-300 shadow-md hover:bg-gray-50 hover:shadow-lg transition-all duration-200"
                                    >
                                        <FaTimes />
                                        <span>Cancel</span>
                                    </motion.button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ExpiAdd;