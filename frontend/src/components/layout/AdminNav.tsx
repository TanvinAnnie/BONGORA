import { NavLink } from "react-router-dom";

const adminLinks = [
  { to: "/admin/dashboard", label: "Overview" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/seller-applications", label: "Applications" },
  { to: "/admin/stores", label: "Stores" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/coupons", label: "Coupons" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/returns", label: "Returns" },
  { to: "/admin/payments", label: "Payments" },
  { to: "/admin/commissions", label: "Commissions" },
];

function AdminNav() {
  return (
    <div className="mb-8 border-b border-gray-200 bg-white px-4 py-3 shadow-xs sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
        {adminLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                isActive
                  ? "bg-[#28231f] text-white"
                  : "text-gray-600 hover:bg-gray-100 hover:text-[#28231f]"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

export default AdminNav;
