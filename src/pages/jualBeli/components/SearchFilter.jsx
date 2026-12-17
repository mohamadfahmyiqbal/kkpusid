import React from "react";
import { Form } from "react-bootstrap";
import { MdSearch } from "react-icons/md";
import SegmentedControl from "../../../components/ui/SegmentedControl";

const SearchFilter = ({
  searchQuery,
  setSearchQuery,
  activeTab,
  setActiveTab,
  tabCounts
}) => {
  return (
    <div className="bg-white rounded-4 p-3 shadow-sm border-light-1">
      <div className="d-flex flex-column gap-3">
        {/* Search Input */}
        <div className="search-wrapper">
          <MdSearch size={22} className="search-icon text-muted" />
          <Form.Control
            type="text"
            placeholder="Cari deskripsi atau tipe transaksi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input border-0 py-2 ps-5 rounded-3 bg-light-soft"
          />
        </div>

        {/* Status filter — mutually exclusive segmented control */}
        <SegmentedControl
          ariaLabel="Filter status transaksi"
          variant="segmented"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: "all", label: "Semua", badge: tabCounts.all },
            { value: "active", label: "Berjalan", badge: tabCounts.active },
            { value: "completed", label: "Selesai", badge: tabCounts.completed },
          ]}
        />
      </div>
    </div>
  );
};

export default SearchFilter;
