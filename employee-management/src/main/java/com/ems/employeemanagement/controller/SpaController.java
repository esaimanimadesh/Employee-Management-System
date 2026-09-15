package com.ems.employeemanagement.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Controller providing clean URL routing to dedicated static HTML pages.
 */
@Controller
public class SpaController {

    @GetMapping("/admin-login")
    public String adminLogin() {
        return "redirect:/admin-login.html";
    }

    @GetMapping(value = {"/employee-login", "/emp-login"})
    public String employeeLogin() {
        return "redirect:/employee-login.html";
    }

    @GetMapping("/dashboard")
    public String dashboard() {
        return "redirect:/dashboard.html";
    }

    @GetMapping("/profile")
    public String profile() {
        return "redirect:/dashboard.html#profile";
    }
}
