import { Component, For, Show } from "solid-js"
import { Price } from "./Serving/Price"
import { NutrientDrawer, AllergenAdditiveChips } from "./Serving/NutrientDrawer"
import { cn } from "~/lib/cn"
import { Recipe } from "~/api/server"
import { Bell, Star } from "./icons"

type ServingProps = Recipe & {
	isFavorite?: boolean
	notificationsEnabled?: boolean
	onToggleFavorite?: () => void
	onToggleNotifications?: () => void
}

export const Serving: Component<ServingProps> = (props) => {
	const meatStrings = ["geflügel", "schwein", "rind"]
	const fishStrings = ["fisch", "fish"]

	return (
		<div class="flex h-fit flex-col items-start justify-center rounded-lg bg-white overflow-clip">
			<Show when={props.aiThumbnail}>
				<img
					src={props.aiThumbnail!.url}
					alt={props.aiThumbnail!.alt}
					class="w-full h-[200px] object-cover"
				/>
			</Show>
			<div class="p-4 flex flex-col gap-4">
				<div class="flex items-start justify-between gap-2">
					<h1 class="text-[14px] font-bold">{props.name}</h1>
					<div class="flex shrink-0 items-center -mt-2 -mr-2">
						<button
							type="button"
							class="flex h-11 w-11 items-center justify-center text-[#D3D3D3] hover:text-[#5A554D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#33EFB3]"
							aria-label={props.isFavorite
								? "Rezept aus Favoriten entfernen"
								: "Rezept zu Favoriten hinzufügen"}
							aria-pressed={props.isFavorite ? "true" : "false"}
							onClick={() => props.onToggleFavorite?.()}>
							<Star
								size={20}
								filled={props.isFavorite}
								class={props.isFavorite ? "text-[#5A554D]" : undefined}
							/>
						</button>
						<button
							type="button"
							class="flex h-11 w-11 items-center justify-center text-[#5A554D] hover:text-[#33EFB3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#33EFB3]"
							aria-label={props.notificationsEnabled
								? "Benachrichtigung deaktivieren"
								: "Benachrichtigung aktivieren"}
							aria-pressed={props.notificationsEnabled ? "true" : "false"}
							onClick={() => props.onToggleNotifications?.()}>
							<Bell
								size={20}
								filled={props.notificationsEnabled}
								class={props.notificationsEnabled ? "text-[#33EFB3]" : undefined}
							/>
						</button>
					</div>
				</div>
				<div class="flex flex-wrap gap-[6px]">
					<Price
						pricePrimary={props.price.students}
						priceSecondary={props.price.employees}
						priceTertiary={props.price.guests}
					/>
					<NutrientDrawer
						name={props.name}
						nutrients={props.nutrients}
						allergens={props.allergens}
						additives={props.additives}
					/>
					<For each={props.features}>
						{(feature) => (
							<Show when={feature.visibleSmall}>
								<div
									class={cn(
										"flex items-center bg-[#D3D6D4] text-[#3e3e3e] px-2 py-1 rounded-[4px] font-noto text-[12px] gap-1 font-semibold ring-inset ring-1 ring-black/10",
										feature.name
											.toLowerCase()
											.includes("vegan") &&
										"bg-[#33EFB3] text-[#354937]",
										(feature.name
											.toLowerCase()
											.includes("vegetarisch") ||
											feature.name
												.toLowerCase()
												.includes("vegetarian")) &&
										"bg-[#CBE288] text-[#444935]",
										meatStrings.some((item) =>
											feature.name
												.toLowerCase()
												.includes(item.toLowerCase())
										) && "bg-[#FFB0A6] text-[#493735]",
										fishStrings.some((item) =>
											feature.name
												.toLowerCase()
												.includes(item.toLowerCase())
										) && "bg-[#90D3FA] text-[#354149]"
									)}>
									{feature.name}
								</div>
							</Show>
						)}
					</For>
					<AllergenAdditiveChips
						allergens={props.allergens}
						additives={props.additives}
					/>
				</div>
			</div>
		</div>
	)
}
