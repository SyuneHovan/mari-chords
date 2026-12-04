import React, { useEffect, useMemo, useState } from "react";
import { adminFetch } from "../lib/adminFetch";
import { Header } from "./Header";
import WaveIcon from "../../public/svgs/wave";
import BackIcon from "../../public/svgs/back";
import { useNavigate, useParams } from "react-router-dom";
import ChordPalette from "../components/ChordPalette";
import { chordsInSong, parseSongText, songToText } from "../lib/chords";
import TextArea from "antd/es/input/TextArea";
import NextDownIcon from "../../public/svgs/nextDown";
import DoneIcon from "../../public/svgs/done";
import { Button, Col, Modal, Row } from "antd";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export const AddSong = () => {
  const [lyrics, setLyrics] = useState("");
  const [parsedLines, setParsedLines] = useState([]);
  const [category, setCategory] = useState("");
  const [name, setName] = useState("");
  const [author, setAuthor] = useState("");
  const [activeWord, setActiveWord] = useState(null);
  
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [jsonInput, setJsonInput] = useState(`[
    { // song 1
      "name": "Home",
      "author": "Passenger",
      "category": "pop",
      "lyrics": [
        [ // line 1
          {"word": "They","chords": ["Am","C"]},
          {"word": "say","chords": ["C"]},
          {"word": "home","chords": []},
          ...  // next word & it's chords
        ],
        ...  // line 2
      ]
    },
    ... // song 2
  ]`);
  
  const navigate = useNavigate();
  const { id } = useParams();
  const editing = Boolean(id);

  // Editing an existing song: load it into the form.
  useEffect(() => {
    if (!id) return;
    fetch(`/api/songs/${id}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(`${data.error || "Error"} (${res.status})`);
        setName(data.name || "");
        setAuthor(data.author || "");
        setCategory(data.category || "");
        setParsedLines(data.lyrics || []);
      })
      .catch((error) =>
        toast.error("Error loading song: " + error.message, { position: "top-center", autoClose: 3000 })
      );
  }, [id]);

  const songChords = useMemo(() => chordsInSong(parsedLines), [parsedLines]);

  const handleNavigate = () => {
    navigate(-1);
  };

  const handleLyricsSubmit = () => {
    if (!lyrics.trim()) {
      toast.error("Lyrics cannot be empty!", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }
    // Text pasted with chords (above the words or in [brackets]) keeps them.
    const lines = parseSongText(lyrics);
    if (lines.length === 0 || lines.every(line => line.length === 0)) {
      toast.error("No valid words found in lyrics!", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }
    setParsedLines(lines);
    setLyrics(""); // Clear the input field after parsing
  };

  const setWordChords = (lineIndex, wordIndex, chords) => {
    setParsedLines((lines) =>
      lines.map((line, l) =>
        l !== lineIndex ? line : line.map((w, i) => (i !== wordIndex ? w : { ...w, chords }))
      )
    );
  };

  const handleChordChange = (lineIndex, wordIndex, chords) => {
    setWordChords(lineIndex, wordIndex, chords.split(",").map(c => c.trim()).filter(Boolean));
  };

  // Tapping a chord in the palette adds it to the chosen word, or removes it if it is there.
  const toggleChord = (chord) => {
    if (!activeWord) return;
    const current = parsedLines[activeWord.lineIndex][activeWord.wordIndex].chords;
    setWordChords(
      activeWord.lineIndex,
      activeWord.wordIndex,
      current.includes(chord) ? current.filter((c) => c !== chord) : [...current, chord]
    );
  };

  // Back from the word view to plain text, to change the words themselves.
  const handleEditText = () => {
    setLyrics(songToText(parsedLines));
    setParsedLines([]);
    setActiveWord(null);
  };

  const handleDelete = () => {
    Modal.confirm({
      title: `Ջնջե՞լ «${name}» երգը`,
      className: "modal-addascode",
      icon: null,
      okText: "Այո",
      cancelText: "Ոչ",
      onOk: async () => {
        try {
          const response = await adminFetch(`/api/delete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: Number(id) }),
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(`${data.error || "Error"} (${response.status})`);
          navigate("/", { replace: true });
        } catch (error) {
          toast.error("Error deleting song: " + error.message, { position: "top-center", autoClose: 3000 });
        }
      },
    });
  };
  
  const handleSaveSong = async () => {
    // Validate inputs
    if (!name.trim()) {
      toast.error("Song title is required!", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }
    if (!author.trim()) {
      toast.error("Author is required!", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }
    if (parsedLines.length === 0) {
      toast.error("Lyrics are required!", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }
  
    const songData = {
      ...(editing ? { id: Number(id) } : {}),
      name,
      author,
      category: category || "uncategorized", // Default category if empty
      lyrics: parsedLines,
    };
  
    console.log("Sending payload to /api/save:", JSON.stringify(songData, null, 2));
  
    const SERVER_URL = window.location.origin;
  
    try {
      const response = await adminFetch(`${SERVER_URL}/api/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(songData), // Send song data directly
      });
  
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Save error response:", errorData);
        throw new Error(`${errorData.error || "Failed to save the song"} (${response.status})`);
      }
  
      const data = await response.json();
      toast.success(data.message, {
        position: "top-center",
        autoClose: 2000,
      });
      setName("");
      setAuthor("");
      setParsedLines([]);
      if (editing) navigate(`/song/${id}`, { replace: true });
      else navigate("/");
    } catch (error) {
      console.error("Error saving song:", error);
      toast.error("Error saving song: " + error.message, {
        position: "top-center",
        autoClose: 3000,
      });
    }
  };

  const handleOpenModal = (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Opening modal, setting isModalVisible to true");
    setIsModalVisible(true);
  };
  
  return (
    <>
      <Header/>
      <ToastContainer
        position="top-center"
        autoClose={3000}
        hideProgressBar
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
        className="mobile-toast"
      />

      <WaveIcon className="waveButton" waveClassName="toTop" pos="top left" onClick={handleNavigate} icon={<BackIcon/>}/>
      <div className="add-song">
        {editing ? (
          <Button className="small bg-terracotta" id="addAsCodeBtn" onClick={handleDelete} type="button">
            Ջնջել երգը
          </Button>
        ) : (
          <Button
            className="small bg-terracotta"
            id="addAsCodeBtn"
            onClick={handleOpenModal}
            type="button"
          >
            {"Աւելացնել կոդով {}"}
          </Button>
        )}
  
        {/* Metadata Inputs */}
        <div>
          <input
            className="filled"
            type="text"
            value={name}
            placeholder="վերնագիր"
            onChange={e => setName(e.target.value)}
          />
          <br />
          <br />
          <input
            className="filled"
            type="text"
            value={author}
            placeholder="հեղինակ"
            onChange={e => setAuthor(e.target.value)}
          />
        </div>
        <br />
        <br />
  
        {/* Lyrics Input */}
        {parsedLines.length === 0 && <div>
          <TextArea
            className="filled"
            value={lyrics}
            onChange={e => setLyrics(e.target.value)}
            placeholder="լրացրու երգի բառերը կամ տեղադրիր երգը ակորդներով..."
            rows={10}
          />
          <p className="hint">
            Կարող ես պատճէնել երգը ակորդների կայքից՝ ակորդները բառերի վերեւի տողում, կամ գրել [Am] բառից առաջ։
          </p>
          <br />
          <button onClick={handleLyricsSubmit} className="small">
            Կցել ակորդներ
          </button>
        </div>}
  
        {/* Parsed Lyrics for Chord Assignment */}
        {parsedLines.length > 0 && (
          <>
            <div className="parsed-lyrics">
              {parsedLines.map((line, lineIndex) => (
                <div key={lineIndex} className="add-line">
                  {line.map((wordObj, wordIndex) => (
                    <span
                      key={wordIndex}
                      className={`add-word-box ${activeWord?.lineIndex === lineIndex && activeWord?.wordIndex === wordIndex ? "active" : ""}`}
                      onClick={e => {
                        e.stopPropagation();
                        setActiveWord({ lineIndex, wordIndex });
                      }}
                    >
                      {wordObj.chords.length > 0 && 
                      (activeWord?.lineIndex !== lineIndex || activeWord?.wordIndex !== wordIndex) && (
                        <span className="add-chord">{wordObj.chords.join(", ")}</span>
                      )}
                      <span className="add-word">{wordObj.word}</span>
                      {activeWord?.lineIndex === lineIndex &&
                        activeWord?.wordIndex === wordIndex && (
                          <input
                            className="add-chord-input"
                            type="text"
                            value={wordObj.chords.join(",")}
                            onChange={e =>
                              handleChordChange(lineIndex, wordIndex, e.target.value)
                            }
                          />
                        )}
                    </span>
                  ))}
                </div>
              ))}
            </div>

            <div className="button-row">
              <button className="small" onClick={handleEditText}>
                Փոխել բառերը
              </button>
              <button className="small bg-terracotta" onClick={handleSaveSong}>
                Պահպանել
              </button>
            </div>

            {activeWord && parsedLines[activeWord.lineIndex]?.[activeWord.wordIndex] && (
              <ChordPalette
                chords={songChords}
                selected={parsedLines[activeWord.lineIndex][activeWord.wordIndex].chords}
                onPick={toggleChord}
                onClear={() => setWordChords(activeWord.lineIndex, activeWord.wordIndex, [])}
                onDone={() => setActiveWord(null)}
              />
            )}
          </>
        )}
      </div>

      <Modal
        title="Add Songs via JSON"
        open={isModalVisible}
        className="modal-addascode"
        onCancel={() => {
          console.log("Closing modal, setting isModalVisible to false");
          setIsModalVisible(false);
        }}
        onOk={async () => {
          try {
            let input = jsonInput.trim();
            if (!input) {
              toast.error("JSON input cannot be empty!", {
                position: "top-center",
                autoClose: 3000,
              });
              return;
            }

            let songs;
            try {
              // Attempt to parse the input as JSON
              songs = JSON.parse(input);
            } catch (parseError) {
              // If parsing fails, try wrapping as an array
              if (!input.startsWith("[") && !input.endsWith("]")) {
                input = `[${input}]`;
                try {
                  songs = JSON.parse(input);
                } catch (secondParseError) {
                  throw new Error("Invalid JSON format");
                }
              } else {
                throw new Error("Invalid JSON format");
              }
            }

            // Ensure songs is an array
            if (!Array.isArray(songs)) {
              songs = [songs]; // Wrap single object in an array
            }

            // Validate that songs array is not empty
            if (songs.length === 0) {
              toast.error("No valid songs found in JSON!", {
                position: "top-center",
                autoClose: 3000,
              });
              return;
            }

            // Process each song
            for (const song of songs) {
              // Validate song object structure
              if (!song.name || !song.author || !song.category || !Array.isArray(song.lyrics)) {
                toast.error(`Invalid song structure for "${song.name || 'unknown song'}"`, {
                  position: "top-center",
                  autoClose: 3000,
                });
                return;
              }

              const response = await adminFetch(`${window.location.origin}/api/save`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ song })
              });

              if (!response.ok) {
                throw new Error(`Failed to save song: ${song.name}`);
              }
            }

            toast.success("Songs added successfully!", {
              position: "top-center",
              autoClose: 2000,
            });
            setIsModalVisible(false);
            setJsonInput("");
            navigate("/");
          } catch (error) {
            toast.error("Error: " + error.message, {
              position: "top-center",
              autoClose: 3000,
            });
          }
        }}
      >
        <TextArea
          rows={10}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder={`[
  { // song 1
    "name": "Home",
    "author": "Passenger",
    "category": "pop",
    "lyrics": [
      [ // line 1
        {"word": "They","chords": ["Am","C"]},
        {"word": "say","chords": ["C"]},
        {"word": "home","chords": []},
        ...  // next word & it's chords
      ],
      ...  // line 2
    ]
  },
  ... // song 2
]`}
        />
      </Modal>
    </>
  );
};