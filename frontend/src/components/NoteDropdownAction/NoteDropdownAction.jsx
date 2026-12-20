import { useEffect, useRef, useState } from "react";
import { FaEllipsisVertical } from "react-icons/fa6";

const NoteDropdownAction = ({
  actions = [],
  position = "right",
  iconColor = "text-slate-500",
  isComplete,
}) => {
  const [showActions, setShowActions] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowActions(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, []);

  const handleToggle = (e) => {
    e.stopPropagation();
    setShowActions((prev) => !prev);
  };

  const handleAction = (e, action) => {
    e.stopPropagation();

    setShowActions(false);

    if (action.onClick) {
      action.onClick();
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
    >
      {/* More Button */}
      <button
        type="button"
        onClick={handleToggle}
        className=" flex items-center justify-center size-8 cursor-pointer rounded-full hover:bg-slate-100 transition-all"
      >
        <FaEllipsisVertical className={`text-lg ${iconColor}`} />
      </button>

      {/* Action Menu */}
      {showActions && (
        <div
          className={`
            absolute
            ${position === "right" ? "right-2" : "left-0"} top-6 z-50 flex-col bg-white border border-slate-200 rounded-lg shadow-lg p-1.5 flex items-start gap-1 whitespace-nowrap
          `}
          onClick={(e) => e.stopPropagation()}
        >
          {actions.map((action, index) => (
            <button
              key={index}
              type="button"
              onClick={(e) => handleAction(e, action)}
              disabled={isComplete == true && action.label == "Edit Note"}
              className={` disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer flex w-full text-slate-600 hover:bg-slate-100 items-center gap-2 px-3 py-2 text-sm rounded-md transition-all hover:text-slate-950`}
            >
              {action.icon && (
                <span className="text-lg shrink-0">{action.icon}</span>
              )}

              <span>{action.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default NoteDropdownAction;
