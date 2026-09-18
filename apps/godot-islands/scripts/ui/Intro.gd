class_name IslandIntro
extends CanvasLayer

## First beat: tell them the job, then get out of the way.

signal finished

var _dim: ColorRect
var _title: Label
var _body: Label
var _hint: Label
var _btn: Button
var _page := 0
var _pages: Array = []


func _ready() -> void:
	layer = 70
	visible = false
	_pages = _build_pages()
	_dim = ColorRect.new()
	_dim.color = Color(0.02, 0.04, 0.07, 0.82)
	_dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_dim)

	_title = Label.new()
	_title.position = Vector2(120, 88)
	_title.size = Vector2(1040, 90)
	_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_title.add_theme_font_size_override("font_size", 42)
	_title.add_theme_color_override("font_color", Color(0.93, 0.88, 0.72))
	_title.add_theme_color_override("font_shadow_color", Color(0.02, 0.04, 0.06, 0.8))
	add_child(_title)

	_body = Label.new()
	_body.position = Vector2(220, 200)
	_body.size = Vector2(840, 280)
	_body.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_body.add_theme_font_size_override("font_size", 26)
	_body.add_theme_color_override("font_color", Color(0.86, 0.9, 0.94))
	add_child(_body)

	_hint = Label.new()
	_hint.position = Vector2(220, 500)
	_hint.size = Vector2(840, 40)
	_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint.add_theme_font_size_override("font_size", 18)
	_hint.add_theme_color_override("font_color", Color(0.7, 0.78, 0.86, 0.85))
	add_child(_hint)

	_btn = Button.new()
	_btn.position = Vector2(430, 560)
	_btn.size = Vector2(420, 72)
	_btn.pressed.connect(_advance)
	add_child(_btn)
	_show_page()


func present() -> void:
	visible = true
	_page = 0
	_pages = _build_pages()
	_show_page()


func _build_pages() -> Array:
	if SaveManager.has_discovered("intro_seen") and not GameState.has_treasure("village_chest"):
		return [{
			"title": "THE RAINY VILLAGE",
			"body": "Pick up where you left the trail.\nFollow the prints. Find the cabin. Read the map.\nThe treasure is still out there in the rain.",
			"hint": "Left stick / WASD to walk. Get close — a button appears.",
			"btn": "BACK INTO THE STORM",
		}]
	if GameState.has_treasure("village_chest"):
		return [{
			"title": "THE RAINY VILLAGE",
			"body": "You already took the chest.\nWalk the village anyway. The rain still changes.",
			"hint": "Left stick / WASD to walk.",
			"btn": "WALK THE VILLAGE",
		}]
	return [
		{
			"title": "THE RAINY VILLAGE",
			"body": "Tonight someone ran from this village.\nThey left wet prints, a half-open cabin,\nand a map with a fresh X.",
			"hint": "This is not a quiz. You explore.",
			"btn": "WHAT DO I DO?",
		},
		{
			"title": "YOUR JOB",
			"body": "1. Walk around. Talk to people.\n2. Follow the muddy prints west, into the trees.\n3. Enter the cabin. Inspect the map. Take the key.\n4. Find three old trees where the river bends.\n5. Search the dark grove. Open the chest. Keep the coins.",
			"hint": "A gold line at the top always tells you the next step.",
			"btn": "HOW DO I MOVE?",
		},
		{
			"title": "CONTROLS",
			"body": "Left stick or WASD — walk.\nWhen you stand close to a door, person, or object,\nENTER / TALK / INSPECT appears on the right.\nTap it, or press E / Space.",
			"hint": "If you’re lost, follow the glowing marker.",
			"btn": "STEP INTO THE RAIN",
		},
	]


func _show_page() -> void:
	var p: Dictionary = _pages[_page]
	_title.text = str(p.title)
	_body.text = str(p.body)
	_hint.text = str(p.hint)
	_btn.text = str(p.btn)


func _advance() -> void:
	if _page < _pages.size() - 1:
		_page += 1
		_show_page()
		return
	SaveManager.discover("intro_seen")
	visible = false
	finished.emit()


func _unhandled_input(event: InputEvent) -> void:
	if not visible:
		return
	if event.is_action_pressed("ui_accept") or event.is_action_pressed("interact"):
		_advance()
		get_viewport().set_input_as_handled()
