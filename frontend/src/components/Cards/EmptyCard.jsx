import imgSrc from "../../assets/addNotes.svg";

const EmptyCard = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center mt-20">
      <img src={imgSrc} alt="No Notes" className="w-100" />
      <p className="w-1/2 text-sm font-medium text-slate-500 text-center leading-7 mt-5">
        {message}
      </p>
      <p className="w-1/2 text-sm font-medium text-slate-500 text-center leading-7">
        Start creating your first note! Click the 'Add' button to note down your
        thoughts, ideas, and reminders. Let's get started!
      </p>
    </div>
  );
};

export default EmptyCard;
