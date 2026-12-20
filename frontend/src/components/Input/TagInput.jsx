import { useState } from "react";
import { MdAdd, MdClose } from "react-icons/md";

const TagInput = ({ tags, setTags , setError}) => {
  const [tagInput, setTagInput] = useState("");

  const handleTagInputChange = (e) => {
    setTagInput(e.target.value);
  };

  const handleAddTag = () => {
    if (tagInput.trim() !== "") {
      setTags([...tags, tagInput.trim()]);
      setError("");
      setTagInput("");
      return;
    }
    setError("Tag cannot be empty");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleAddTag();
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  return (
    <div>
      {tags?.length > 0 && (
        <div className="flex gap-2 flex-wrap mt-2 items-center">
          {tags.map((tag, index) => (
            <span
              key={index}
              className="flex items-center gap-1 bg-blue-100 text-blue-700 px-2 py-1 rounded text-sm"
            >
              # {tag}
              <button
                className="cursor-pointer"
                onClick={() => handleRemoveTag(tag)}
              >
                <MdClose />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 my-3">
        <input
          type="text"
          className="w-2/3 md:w-fit text-sm bg-transparent border px-3 py-2 rounded"
          placeholder="Add Tags"
          value={tagInput}
          onChange={handleTagInputChange}
          onKeyPress={handleKeyPress}
        />
        <button
          className="cursor-pointer"
          onClick={() => {
            handleAddTag();
          }}
        >
          <MdAdd className="text-2xl text-blue-500 hover:text-blue-700" />
        </button>
        {/* {error && <div className="w-full text-red-500 text-xs">{error}</div>} */}
      </div>
    </div>
  );
};

export default TagInput;
