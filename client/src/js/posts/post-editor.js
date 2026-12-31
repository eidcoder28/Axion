import * as validators from "@shared/validation-schemas.js";
import $ from "cash-dom";
import Swal from "sweetalert2";
import templates from "@app/common/templates.js";
import { errorMsgs } from "@shared/core-messages.js";

export default async function openPostEditor(title = "Post editor", initial = {}) {
    const initialData = {
        title: initial.title ?? "",
        content: initial.content ?? ""
    }

    return Swal.fire({
        title,
        html: templates.postEditor(),
        showCancelButton: true,
        confirmButtonText: "Submit",
        didOpen: () => {
            const popup = $(Swal.getPopup());

            popup.find("#post-editor-title").val(initialData.title);
            popup.find("#post-editor-content").val(initialData.content);
        },

        preConfirm: () => {
            const popup = $(Swal.getPopup());
            const title = popup.find("#post-editor-title").val();
            const content = popup.find("#post-editor-content").val();
            const parsed = validators.postInputSchema.safeParse({ title, content });

            if (!parsed.success) {
                return Swal.showValidationMessage(parsed.error.issues[0].message);
            }

            if (
                parsed.data.title === initialData.title &&
                parsed.data.content === initialData.content
            ) {
                return Swal.showValidationMessage(errorMsgs.noChanges());
            }

            return parsed.data;
        }
    });
}