import {
  MdClose,
  MdLockReset,
  MdLogout,
  MdNoAccounts,
  MdOutlineGroupOff,
} from "react-icons/md";
import MaleAvatar from "../../assets/man.png";
import FemaleAvatar from "../../assets/woman.png";

const UserDetails = ({
  userInfo,
  onClose,
  onResetPassword,
  onDeactiveAccount,
  onDeleteAccount,
  onLogout,
}) => {
  const noteActions = [
    {
      label: "Reset you passward",
      icon: <MdLockReset />,
      onClick: onResetPassword,
    },
    {
      label: "Deactivate your account",
      icon: <MdOutlineGroupOff />,
      onClick: onDeactiveAccount,
    },
    {
      label: "Delete your account",
      icon: <MdNoAccounts />,
      onClick: onDeleteAccount,
    },
    {
      label: "Logout",
      icon: <MdLogout />,
      onClick: onLogout,
    },
  ];

  const handleAction = (e, action) => {
    e.stopPropagation();

    if (action.onClick) {
      action.onClick();
    }

    onClose();
  };

  return (
    <div>
      <button
        className="font-medium absolute top-5 right-5 cursor-pointer"
        onClick={onClose}
      >
        <MdClose className="text-blue-500 hover:text-blue-700 text-2xl" />
      </button>

      <div className="flex flex-col items-center justify-center gap-2 ">
        <div className="size-32 rounded-full">
          <img
            src={userInfo?.gender == "male" ? MaleAvatar : FemaleAvatar}
            alt={userInfo?.fullName || "Avatar"}
          />
        </div>
        <div className="font-medium capitalize">{userInfo?.fullName}</div>
      </div>

      <div className="flex mt-5 flex-col">
        {noteActions.map((action, index) => (
          <button
            key={index}
            type="button"
            onClick={(e) => handleAction(e, action)}
            className={` cursor-pointer flex w-full text-slate-600 hover:bg-slate-100 items-center gap-2 px-3 py-2 rounded-md transition-all hover:text-slate-950`}
          >
            {action.icon && (
              <span className="text-xl shrink-0">{action.icon}</span>
            )}

            <span className="text-nowrap">{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default UserDetails;
