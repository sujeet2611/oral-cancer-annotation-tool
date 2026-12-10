import React from "react";
import {
  FaMousePointer,
  FaVectorSquare,
  FaTrash,
  FaUndo,
  FaRedo,
  FaSearchPlus,
  FaSearchMinus,
  FaSave,
  FaCheckCircle
} from "react-icons/fa";

const Toolbar = ({
  tool,
  setTool,
  zoomIn,
  zoomOut,
  undo,
  redo,
  deleteSelected,
  saveDraft,
  submitAnnotation
}) => {

  return (

    <div className="toolbar">

      <button
        className={tool==="select"?"activeTool":""}
        onClick={()=>setTool("select")}
      >
        <FaMousePointer/>
        <span>Select</span>
      </button>

      <button
        className={tool==="rectangle"?"activeTool":""}
        onClick={()=>setTool("rectangle")}
      >
        <FaVectorSquare/>
        <span>Rectangle</span>
      </button>

      <button onClick={undo}>
        <FaUndo/>
        <span>Undo</span>
      </button>

      <button onClick={redo}>
        <FaRedo/>
        <span>Redo</span>
      </button>

      <button onClick={zoomIn}>
        <FaSearchPlus/>
        <span>Zoom In</span>
      </button>

      <button onClick={zoomOut}>
        <FaSearchMinus/>
        <span>Zoom Out</span>
      </button>

      <button onClick={deleteSelected}>
        <FaTrash/>
        <span>Delete</span>
      </button>

      <div className="toolbarSpacer"/>

      <button
        className="saveButton"
        onClick={saveDraft}
      >
        <FaSave/>
        Save Draft
      </button>

      <button
        className="submitButton"
        onClick={submitAnnotation}
      >
        <FaCheckCircle/>
        Submit
      </button>

    </div>

  );

};

export default Toolbar;