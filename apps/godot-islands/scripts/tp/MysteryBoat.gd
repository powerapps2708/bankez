class_name MysteryBoat
extends Node

signal solved(payout: int)

const CLUE_META := {
	"empty_dock": { "title": "Empty dock", "body": "The water still holds the shape of a hull." },
	"wet_rope": { "title": "Wet rope", "body": "Cut. Recently." },
	"footprints": { "title": "Prints", "body": "Two sets. One hurried." },
	"dropped_umbrella": { "title": "Umbrella", "body": "Not from this weather. Left on purpose." },
	"broken_lantern": { "title": "Lantern", "body": "The glass is still warm." },
	"strange_note": { "title": "Note", "body": "West of the bridge. Before dawn." },
	"fisher": { "title": "Dockhand", "body": "I heard oars. Then nothing." },
}

var found: Array = []
var closed := false
var used_hint := false
var started_at := 0.0


func begin() -> void:
	found = []
	closed = false
	used_hint = false
	started_at = Time.get_ticks_msec() / 1000.0
	GameState.mystery_quiet = false
	GameState.notify_quest()


func inspect(id: String) -> Dictionary:
	var meta: Dictionary = CLUE_META.get(id, { "title": id, "body": "" })
	if id not in found and CLUE_META.has(id):
		found.append(id)
		SaveManager.discover("boat_" + id)
		GameState.notify_quest()
	return meta


func ready_to_close() -> bool:
	return found.size() >= 4 and not closed


func close_case() -> int:
	if closed:
		return 0
	closed = true
	var elapsed := (Time.get_ticks_msec() / 1000.0) - started_at
	var pay := 500
	if elapsed < 90.0 and found.size() >= 5:
		pay = 750
	if found.size() >= 6:
		pay = 1000
	if found.size() >= 6 and not used_hint:
		pay = 1500
	if GameState.has_treasure("missing_boat"):
		pay = mini(pay, 200)
	else:
		GameState.add_treasure("missing_boat")
	GameState.mystery_quiet = true
	GameState.notify_quest()
	solved.emit(pay)
	return pay


func hint_text() -> String:
	used_hint = true
	for id in CLUE_META.keys():
		if id not in found:
			return "Look near the water." if id in ["empty_dock", "wet_rope", "fisher"] else "The road still remembers."
	return "You already have enough."
